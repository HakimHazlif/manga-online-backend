// Add this line to let TypeScript know about the jest global
declare const jest: any;

export const mockRequest = (overrides = {}) => ({
  headers: {},
  params: {},
  query: {},
  body: {},
  ...overrides
})

export const mockResponse = () => {
  const res: any = {}
  res.locals = {}
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res)
  res.send = jest.fn().mockReturnValue(res)
  return res
}

export const mockNext = () => jest.fn()
