use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};

/// Error type returned by handlers; renders as a plain-text body so the web
/// client's `http()` wrapper surfaces the message (matching how `invoke` rejects).
pub struct AppError(pub StatusCode, pub String);

impl AppError {
    pub fn bad_request(msg: impl ToString) -> Self {
        AppError(StatusCode::BAD_REQUEST, msg.to_string())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        (self.0, self.1).into_response()
    }
}

impl From<rusqlite::Error> for AppError {
    fn from(e: rusqlite::Error) -> Self {
        AppError(StatusCode::INTERNAL_SERVER_ERROR, e.to_string())
    }
}
