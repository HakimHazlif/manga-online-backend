export const commentImageSelector = {
  id: true,
  imageUrl: true,
  createdAt: true,
  updatedAt: true
}

export const commentSelector = {
  id: true,
  content: true,
  parentId: true,
  referenceId: true,
  status: true,
  userId: true,
  images: {
    select: commentImageSelector
  }
}
