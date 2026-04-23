export function ErrorMessage({ error }) {
  if (!error) {
    return null;
  }

  const normalizedError = typeof error === "string" ? { message: error } : error;

  return (
    <div className="error-box">
      <p className="error-text">{normalizedError.message}</p>
      {normalizedError.details ? <p className="error-detail">{normalizedError.details}</p> : null}
    </div>
  );
}
