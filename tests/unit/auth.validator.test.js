const { validateLogin, validateRefresh } = require('../../src/validators/auth.validator');

describe('Auth Validators Unit Tests', () => {
  let mockRequest;
  let mockResponse;
  let nextFunction;

  beforeEach(() => {
    mockRequest = { body: {} };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    nextFunction = jest.fn();
  });

  describe('validateLogin', () => {
    it('should call next() if email and password are valid', () => {
      mockRequest.body = { email: 'user@example.com', password: 'password123' };
      validateLogin(mockRequest, mockResponse, nextFunction);
      expect(nextFunction).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should return 400 validation error if email is missing', () => {
      mockRequest.body = { password: 'password123' };
      validateLogin(mockRequest, mockResponse, nextFunction);
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Validation failed',
            details: expect.arrayContaining([
              expect.objectContaining({ field: 'email', message: 'Email is required' })
            ])
          })
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 400 validation error if email format is invalid', () => {
      mockRequest.body = { email: 'invalidemail', password: 'password123' };
      validateLogin(mockRequest, mockResponse, nextFunction);
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: expect.arrayContaining([
              expect.objectContaining({ field: 'email', message: 'Invalid email format' })
            ])
          })
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 400 validation error if password is missing', () => {
      mockRequest.body = { email: 'user@example.com' };
      validateLogin(mockRequest, mockResponse, nextFunction);
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            details: expect.arrayContaining([
              expect.objectContaining({ field: 'password', message: 'Password is required' })
            ])
          })
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });
  });

  describe('validateRefresh', () => {
    it('should call next() if refreshToken is present', () => {
      mockRequest.body = { refreshToken: 'validRefresh' };
      validateRefresh(mockRequest, mockResponse, nextFunction);
      expect(nextFunction).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should return 400 validation error if refreshToken is missing', () => {
      validateRefresh(mockRequest, mockResponse, nextFunction);
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Validation failed',
            details: expect.arrayContaining([
              expect.objectContaining({
                field: 'refreshToken',
                message: 'Refresh token is required'
              })
            ])
          })
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });
  });
});
