import AppError from './AppError'

const MESSAGES: Record<string, string> = {
  LIMIT_FILE_SIZE: 'حجم الصورة يتجاوز الحد المسموح به',
  LIMIT_FILE_COUNT: 'عدد الصور يتجاوز الحد المسموح به',
  LIMIT_UNEXPECTED_FILE:
    'عدد الصور يتجاوز الحد المسموح به أو اسم الحقل غير صالح',
  LIMIT_PART_COUNT: 'الطلب يحتوي على أجزاء كثيرة',
  LIMIT_FIELD_KEY: 'اسم أحد الحقول طويل جدا',
  LIMIT_FIELD_VALUE: 'قيمة أحد الحقول طويلة جدا',
  LIMIT_FIELD_COUNT: 'الطلب يحتوي على حقول كثيرة'
}

/** Upload limits broken by the client are request errors, not server faults. */
export const handleMulterError = (code?: string) =>
  new AppError((code && MESSAGES[code]) || 'تعذر رفع الملفات', 400)
