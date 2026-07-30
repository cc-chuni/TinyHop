import { HttpError } from '../utils/http-error.js'

function fieldsFromIssues(issues) {
  return Object.fromEntries(
    issues.map((issue) => [issue.path.join('.') || 'request', issue.message]),
  )
}

export function validate(schema, source = 'body') {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source])
    if (!result.success) {
      next(
        new HttpError(
          400,
          'VALIDATION_ERROR',
          '請檢查輸入內容。',
          fieldsFromIssues(result.error.issues),
        ),
      )
      return
    }

    if (source === 'query') {
      request.validatedQuery = result.data
    } else {
      request[source] = result.data
    }
    next()
  }
}
