use std::sync::{Arc, Mutex};

use axum::routing::{delete, get, post, put};
use axum::Router;
use rusqlite::Connection;
use tower_http::cors::CorsLayer;

mod auth;
mod db;
mod error;
mod handlers;
mod migrations;
mod models;

/// Shared server state: the SQLite connection and the (optional) API token.
pub struct AppState {
    pub db: Mutex<Connection>,
    pub token: Option<String>,
}

fn router(state: Arc<AppState>) -> Router {
    let protected = Router::new()
        // Exercises
        .route(
            "/exercises",
            get(handlers::list_exercises).post(handlers::create_exercise),
        )
        .route(
            "/exercises/:id",
            get(handlers::get_exercise)
                .put(handlers::update_exercise)
                .delete(handlers::delete_exercise),
        )
        .route("/exercises/:id/progress", get(handlers::exercise_progress))
        .route("/exercises/:id/records", get(handlers::exercise_records))
        .route(
            "/exercises/:id/last-performance",
            get(handlers::exercise_last_performance),
        )
        // Routines
        .route(
            "/routines",
            get(handlers::list_routines).post(handlers::create_routine),
        )
        .route(
            "/routines/:id",
            get(handlers::get_routine)
                .put(handlers::update_routine)
                .delete(handlers::delete_routine),
        )
        // Workouts
        .route(
            "/workouts",
            get(handlers::list_workouts).post(handlers::start_workout),
        )
        .route(
            "/workouts/:id",
            get(handlers::get_workout).delete(handlers::delete_workout),
        )
        .route("/workouts/:id/finish", post(handlers::finish_workout))
        .route("/workouts/:id/sets", post(handlers::add_set))
        .route(
            "/sets/:id",
            put(handlers::update_set).delete(handlers::delete_set),
        )
        // Metrics
        .route(
            "/body-metrics",
            get(handlers::list_body_metrics).post(handlers::add_body_metric),
        )
        .route("/body-metrics/:id", delete(handlers::delete_body_metric))
        .route("/muscle-volume", get(handlers::muscle_volume))
        // Backup
        .route("/export", get(handlers::export_data))
        .route("/import", post(handlers::import_data))
        .layer(axum::middleware::from_fn_with_state(
            state.clone(),
            auth::require_token,
        ))
        .with_state(state);

    // `/health` stays public; everything else requires the token.
    Router::new()
        .route("/health", get(|| async { "ok" }))
        .merge(protected)
        .layer(CorsLayer::permissive())
}

#[tokio::main]
async fn main() {
    let db_path = std::env::var("DATABASE_PATH").unwrap_or_else(|_| "fitness.db".to_string());
    let token = std::env::var("API_TOKEN").ok().filter(|s| !s.is_empty());
    let bind = std::env::var("BIND").unwrap_or_else(|_| "0.0.0.0:8080".to_string());

    let conn = db::open(&db_path).expect("failed to open database");
    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        token: token.clone(),
    });

    if token.is_none() {
        eprintln!("WARNING: API_TOKEN is not set — the server is unauthenticated.");
    }

    let listener = tokio::net::TcpListener::bind(&bind)
        .await
        .expect("failed to bind");
    println!("fitness-server listening on http://{bind} (db: {db_path})");
    axum::serve(listener, router(state)).await.unwrap();
}
