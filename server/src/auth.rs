use std::sync::Arc;

use axum::extract::{Request, State};
use axum::http::{header::AUTHORIZATION, Method, StatusCode};
use axum::middleware::Next;
use axum::response::Response;

use crate::AppState;

/// Require `Authorization: Bearer <API_TOKEN>` on every request when a token is
/// configured. CORS preflight (OPTIONS) is always allowed through. When no token
/// is set the server is open (intended for trusted/local use only).
pub async fn require_token(
    State(state): State<Arc<AppState>>,
    req: Request,
    next: Next,
) -> Result<Response, (StatusCode, &'static str)> {
    if req.method() == Method::OPTIONS {
        return Ok(next.run(req).await);
    }
    if let Some(token) = &state.token {
        let expected = format!("Bearer {token}");
        let provided = req
            .headers()
            .get(AUTHORIZATION)
            .and_then(|v| v.to_str().ok());
        if provided != Some(expected.as_str()) {
            return Err((StatusCode::UNAUTHORIZED, "Unauthorized"));
        }
    }
    Ok(next.run(req).await)
}
