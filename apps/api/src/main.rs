//! Composition root: picks the adapters and starts the HTTP server.

mod http;

use std::{env, error::Error, sync::Arc};

use domain::Raid;
use infrastructure::InMemoryRaidRepository;
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let addr = env::var("API_ADDR").unwrap_or_else(|_| "127.0.0.1:8080".into());
    let repo = Arc::new(InMemoryRaidRepository::new([Raid::new(1, 100)]));

    let listener = TcpListener::bind(&addr).await?;
    println!("api listening on http://{}", listener.local_addr()?);
    axum::serve(listener, http::router(repo))
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await?;
    Ok(())
}
