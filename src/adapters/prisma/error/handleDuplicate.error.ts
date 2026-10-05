import HttpError from '../../../common/interfaces/HttpError'
import { matchRexegError } from '../../../utils/helperFuns'
import AppError from '../../../utils/error/AppError'

export const handlePrismaDuplicateError = (err: HttpError) => {
  const regex = /Unique constraint failed on the constraint: `(.+?)`/

  const [_, constraint] = matchRexegError(
    regex,
    err.message,
    'إدخال مكرر. يرجى استعمال قيمة أخرى'
  )

  switch (constraint) {
    case 'users_email_unique':
      return new AppError(
        'البريد الإلكتروني مستعمل بالفعل. يرجى استعمال بريد إلكتروني آخر',
        400
      )
    case 'users_username_unique':
      return new AppError(
        'اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر',
        400
      )
    case 'user_manga_unique':
      return new AppError('لا يمكن إضافة نفس المانجا أكثر من مرة', 400)
    case 'user_chapter_unique':
      return new AppError('لا يمكن إضافة نفس الفصل أكثر من مرة', 400)
    case 'user_chapter_comment_unique':
    case 'user_manga_comment_unique':
    case 'user_post_comment_unique':
      return new AppError('لا يمكن إضافة تفاعل مكرر لهذا التعليق', 400)
    case 'permissions_name_unique':
      return new AppError('لا يمكن إضافة أذونة مكرر.', 400)
    case 'roles_name_unique':
      return new AppError('لا يمكن إضافة دور مكرر.', 400)
    case 'roles_slug_unique':
      return new AppError('لا يمكن إضافة slug مكرر لدور ما.', 400)
    default:
      return new AppError('إدخال مكرر. يرجى استعمال قيمة أخرى', 400)
  }
}
