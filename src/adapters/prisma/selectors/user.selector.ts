export const userSelector = {
  id: true,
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

export const joinedUserSelector = {
  id: true,
  username: true,
  email: true,
  avatar: true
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

export const dashboardUserSelector = {
  id: true,
  username: true,
  email: true,
  avatar: true,
  authProvider: true,
  roleId: true,
  status: true,
  isVerified: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
  role: { id: true, name: true }
}
