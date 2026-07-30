const authorize = require('../../src/middleware/authorize.middleware');

describe('Authorize Middleware Unit Tests', () => {
  let mockRequest;
  let mockResponse;
  let nextFunction;

  beforeEach(() => {
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    nextFunction = jest.fn();
  });

  it('should return 401 if user is not attached to request', () => {
    const middleware = authorize(['DOCTOR']);
    middleware(mockRequest, mockResponse, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: { message: 'Authentication required' }
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 403 if user role is not allowed', () => {
    mockRequest.user = { role: 'PATIENT' };
    const middleware = authorize(['DOCTOR']);
    middleware(mockRequest, mockResponse, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(403);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: { message: 'Access forbidden: Insufficient permissions' }
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should call next() if user role is allowed', () => {
    mockRequest.user = { role: 'DOCTOR' };
    const middleware = authorize(['DOCTOR']);
    middleware(mockRequest, mockResponse, nextFunction);

    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('should call next() if multiple roles are allowed and user role matches one', () => {
    mockRequest.user = { role: 'PATIENT' };
    const middleware = authorize(['DOCTOR', 'PATIENT']);
    middleware(mockRequest, mockResponse, nextFunction);

    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.status).not.toHaveBeenCalled();
  });
});
