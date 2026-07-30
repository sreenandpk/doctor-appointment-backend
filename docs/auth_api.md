# Authentication API Documentation

All authentication routes are prefixed with `/api/v1/auth`.

---

## Headers

Protected endpoints require the `Authorization` header in the following format:
```http
Authorization: Bearer <access_token>
```

---

## Endpoints

### 1. User Login
Authenticate a user (Doctor or Patient) and receive a JWT access token and a refresh token.

*   **URL:** `/api/v1/auth/login`
*   **Method:** `POST`
*   **Auth Required:** No
*   **Request Body:**
    ```json
    {
      "email": "doctor1@example.com",
      "password": "password123"
    }
    ```
*   **Success Response (200 OK):**
    ```json
    {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi...",
      "user": {
        "id": "00000000-0000-4000-8000-000000000001",
        "email": "doctor1@example.com",
        "role": "DOCTOR"
      }
    }
    ```
*   **Error Responses:**
    *   **400 Bad Request (Validation failure):**
        ```json
        {
          "error": {
            "message": "Validation failed",
            "details": [
              { "field": "email", "message": "Invalid email format" }
            ]
          }
        }
        ```
    *   **401 Unauthorized (Invalid credentials or inactive user):**
        ```json
        {
          "error": {
            "message": "Invalid email or password"
          }
        }
        ```

---

### 2. Refresh Token Rotation
Request a new Access Token and Refresh Token using an active Refresh Token. Operates under the **Refresh Token Rotation** flow (invalidates the old token and issues a new pair).

*   **URL:** `/api/v1/auth/refresh`
*   **Method:** `POST`
*   **Auth Required:** No
*   **Request Body:**
    ```json
    {
      "refreshToken": "eyJhbGciOi..."
    }
    ```
*   **Success Response (200 OK):**
    ```json
    {
      "accessToken": "eyJhbGciOiNewAccessToken...",
      "refreshToken": "eyJhbGciOiNewRefreshToken..."
    }
    ```
*   **Error Responses:**
    *   **400 Bad Request:** Missing refresh token.
    *   **401 Unauthorized:** Invalid, expired, or already-revoked refresh token.

---

### 3. User Logout
Revoke the provided refresh token, invalidating the session.

*   **URL:** `/api/v1/auth/logout`
*   **Method:** `POST`
*   **Auth Required:** Yes (`Bearer <access_token>`)
*   **Request Body (Optional but recommended):**
    ```json
    {
      "refreshToken": "eyJhbGciOi..."
    }
    ```
    *Note: If no refresh token is provided in the body, all active sessions for the authenticated user will be revoked.*
*   **Success Response (200 OK):**
    ```json
    {
      "message": "Logged out successfully"
    }
    ```
*   **Error Responses:**
    *   **401 Unauthorized:** Missing or invalid access token.

---

### 4. Get Current User profile
Retrieve details of the currently authenticated user session.

*   **URL:** `/api/v1/auth/me`
*   **Method:** `GET`
*   **Auth Required:** Yes (`Bearer <access_token>`)
*   **Success Response (200 OK):**
    ```json
    {
      "user": {
        "id": "00000000-0000-4000-8000-000000000001",
        "email": "doctor1@example.com",
        "role": "DOCTOR",
        "isActive": true
      }
    }
    ```
*   **Error Responses:**
    *   **401 Unauthorized:** Invalid, missing, or expired access token.
