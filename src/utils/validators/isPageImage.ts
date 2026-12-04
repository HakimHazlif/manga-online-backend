import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments
} from 'class-validator'

const INTERNAL_PATH = /^(?!\/\/)[\w\-./]+$/

export function IsPageImage(options?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    return registerDecorator({
      name: 'isPageImage',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          if (typeof value !== 'string') return false

          const { external } = args.object as { external?: boolean }

          if (external) {
            try {
              const { protocol } = new URL(value)
              return protocol === 'https:' || protocol === 'http:'
            } catch {
              return false
            }
          }

          return INTERNAL_PATH.test(value) && !value.includes('..')
        },

        defaultMessage(args: ValidationArguments) {
          const { external } = args.object as { external?: boolean }

          return external
            ? `يجب أن تكون صورة الصفحة رابطا يبدأ ب http أو https`
            : 'مسار صورة الصفحة غير صالح'
        }
      }
    })
  }
}
