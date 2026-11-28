export function validationError(errors) {
  return { ok: false, error: 'Validation failed', errors };
}

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(
        validationError(
          result.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      );
    }
    req.body = result.data;
    next();
  };
}
