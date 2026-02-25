import { mockNext, mockRequest, mockResponse } from '../../test/mock/http.mock'
import { getGuestIpAddress } from './getGuestIpAddress.middleware'

describe('getGuestIpAddress middleware', () => {
  it('should use req.ip when available', async () => {
    const req = mockRequest({
      ip: '192.168.1.1',
      headers: {},
      socket: {}
    })

    const next = mockNext()

    await getGuestIpAddress(req as any, mockResponse() as any, next)

    expect(req.ipAddress).toBe('192.168.1.1')
    expect(next).toHaveBeenCalledWith()
  })

  it('should use x-forwarded-for string header when req.ip is missing', async () => {
    const req: any = mockRequest({
      ip: undefined,
      headers: { 'x-forwarded-for': '10.0.0.1, 10.0.0.2' },
      socket: {}
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    // ✅ takes first IP from comma-separated string
    expect(req.ipAddress).toBe('10.0.0.1')
    expect(next).toHaveBeenCalledWith()
  })

  it('should use first element when x-forwarded-for is an array', async () => {
    const req: any = mockRequest({
      ip: undefined,
      headers: { 'x-forwarded-for': ['10.0.0.1', '10.0.0.2'] },
      socket: {}
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    expect(req.ipAddress).toBe('10.0.0.1')
    expect(next).toHaveBeenCalledWith()
  })

  it('should fallback to socket.remoteAddress when no ip or header', async () => {
    const req: any = mockRequest({
      ip: undefined,
      headers: {},
      socket: { remoteAddress: '127.0.0.1' }
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    expect(req.ipAddress).toBe('127.0.0.1')
    expect(next).toHaveBeenCalledWith()
  })

  it('should set ipAddress to undefined when no ip source is available', async () => {
    const req: any = mockRequest({
      ip: undefined,
      headers: {},
      socket: { remoteAddress: undefined }
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    expect(req.ipAddress).toBeUndefined()
    expect(next).toHaveBeenCalledWith()
  })

  it('should prioritize req.ip over x-forwarded-for', async () => {
    const req: any = mockRequest({
      ip: '192.168.1.1',
      headers: { 'x-forwarded-for': '10.0.0.1' },
      socket: { remoteAddress: '127.0.0.1' }
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    expect(req.ipAddress).toBe('192.168.1.1')
  })

  it('should prioritize x-forwarded-for over socket.remoteAddress', async () => {
    const req: any = mockRequest({
      ip: undefined,
      headers: { 'x-forwarded-for': '10.0.0.1' },
      socket: { remoteAddress: '127.0.0.1' }
    })
    const next = mockNext()

    await getGuestIpAddress(req, mockResponse(), next)

    expect(req.ipAddress).toBe('10.0.0.1')
  })
})
