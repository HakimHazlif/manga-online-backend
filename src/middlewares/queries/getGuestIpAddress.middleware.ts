import catchAsync from '../../utils/catchAsync'

export const getGuestIpAddress = catchAsync(async (req, res, next) => {
  const forwardedFor = req.headers['x-forwarded-for']
  const ipAddress =
    req.ip ||
    (typeof forwardedFor === 'string'
      ? forwardedFor.split(',')[0]
      : forwardedFor?.[0]) ||
    req.socket.remoteAddress

  req.ipAddress = ipAddress
  next()
})
