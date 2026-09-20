export const userSelector = {
  username: true,
  email: true,
  bio: true,
  avatar: true,
  theme: true,
  notify: true,
  roleId: true,
  status: true,
  isVerified: true
}

export const safeUserSelector = {
  ...userSelector,
  id: true,
  providerId: true,
  authProvider: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
  passwordChangedAt: true
}
