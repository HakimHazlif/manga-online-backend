export const mockRequest = (overrides = {}) => ({
  headers: {},
  socket: {},
  params: {},
  query: {},
  body: {},
  baseUrl: '',
  ip: '',
  ipAddress: '',
  user: { id: 1 },
  ...overrides
})

export const mockResponse = () => {
  const res: any = {}
  res.locals = {
    filterQueries: {},
    pagination: { offset: 0, limit: 20 },
    sortation: { sortBy: 'id', sortOrder: 'ASC' }
  }
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res)
  res.send = jest.fn().mockReturnValue(res)
  res.sendStatus = jest.fn().mockReturnValue(res)
  return res
}

export const mockNext = () => jest.fn()
