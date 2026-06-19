/**
 * Normalize Axios / API errors for user-facing messages.
 * @param {unknown} err
 * @returns {string}
 */
export function getErrorMessage(err) {
  if (!err) return "Request failed";
  if (typeof err === "string") return err;
  const data = err.response?.data;
  if (data && typeof data.message === "string") return data.message;
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    const first = data.detail[0];
    if (first && typeof first.msg === "string") return first.msg;
  }
  if (err instanceof Error) return err.message;
  return "Request failed";
}
