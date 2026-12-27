use std::sync::Arc;

use application::{RaidError, RaidRepository, get_raid, tap_raid};
use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{get, post},
};
use domain::Raid;
use serde::Serialize;

pub fn router<R: RaidRepository + 'static>(repo: Arc<R>) -> Router {
    Router::new()
        .route("/health", get(|| async { "ok" }))
        .route("/raids/{id}", get(show::<R>))
        .route("/raids/{id}/taps", post(tap::<R>))
        .with_state(repo)
}

#[derive(Serialize)]
struct RaidBody {
    id: u64,
    hp: u32,
    max_hp: u32,
}

impl From<Raid> for RaidBody {
    fn from(raid: Raid) -> Self {
        Self {
            id: raid.id(),
            hp: raid.hp(),
            max_hp: raid.max_hp(),
        }
    }
}

#[derive(Serialize)]
struct ErrorBody {
    error: &'static str,
}

struct ApiError(RaidError);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, error) = match self.0 {
            RaidError::NotFound => (StatusCode::NOT_FOUND, "raid_not_found"),
            RaidError::AlreadyDefeated => (StatusCode::CONFLICT, "raid_already_defeated"),
        };
        (status, Json(ErrorBody { error })).into_response()
    }
}

type ApiResult = Result<Json<RaidBody>, ApiError>;

async fn show<R: RaidRepository>(State(repo): State<Arc<R>>, Path(id): Path<u64>) -> ApiResult {
    let raid = get_raid(&*repo, id).await.map_err(ApiError)?;
    Ok(Json(raid.into()))
}

async fn tap<R: RaidRepository>(State(repo): State<Arc<R>>, Path(id): Path<u64>) -> ApiResult {
    let raid = tap_raid(&*repo, id).await.map_err(ApiError)?;
    Ok(Json(raid.into()))
}

#[cfg(test)]
mod tests {
    use axum::{
        body::{Body, to_bytes},
        http::Request,
    };
    use infrastructure::InMemoryRaidRepository;
    use tower::ServiceExt;

    use super::*;

    async fn send(app: &Router, method: &str, uri: &str) -> (StatusCode, String) {
        let request = Request::builder()
            .method(method)
            .uri(uri)
            .body(Body::empty())
            .unwrap();
        let response = app.clone().oneshot(request).await.unwrap();
        let status = response.status();
        let body = to_bytes(response.into_body(), 1024).await.unwrap();
        (status, String::from_utf8(body.to_vec()).unwrap())
    }

    #[tokio::test]
    async fn tapping_a_raid_over_http() {
        let app = router(Arc::new(InMemoryRaidRepository::new([Raid::new(1, 1)])));

        let (status, body) = send(&app, "POST", "/raids/1/taps").await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(body, r#"{"id":1,"hp":0,"max_hp":1}"#);

        let (status, _) = send(&app, "POST", "/raids/1/taps").await;
        assert_eq!(status, StatusCode::CONFLICT);

        let (status, body) = send(&app, "GET", "/raids/1").await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(body, r#"{"id":1,"hp":0,"max_hp":1}"#);

        let (status, _) = send(&app, "GET", "/raids/2").await;
        assert_eq!(status, StatusCode::NOT_FOUND);
    }
}
