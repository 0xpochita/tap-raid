//! Use cases and the ports they need. Knows the domain, not HTTP or storage.

use domain::{AlreadyDefeated, Raid};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RaidError {
    NotFound,
    AlreadyDefeated,
}

impl From<AlreadyDefeated> for RaidError {
    fn from(_: AlreadyDefeated) -> Self {
        Self::AlreadyDefeated
    }
}

pub trait RaidRepository: Send + Sync {
    fn find(&self, id: u64) -> impl Future<Output = Option<Raid>> + Send;

    /// Applies `change` atomically, so concurrent taps are never lost.
    /// Nothing is stored when `change` fails.
    fn update(
        &self,
        id: u64,
        change: impl FnOnce(&mut Raid) -> Result<(), RaidError> + Send,
    ) -> impl Future<Output = Result<Raid, RaidError>> + Send;
}

pub async fn get_raid(repo: &impl RaidRepository, id: u64) -> Result<Raid, RaidError> {
    repo.find(id).await.ok_or(RaidError::NotFound)
}

pub async fn tap_raid(repo: &impl RaidRepository, id: u64) -> Result<Raid, RaidError> {
    repo.update(id, |raid| Ok(raid.tap()?)).await
}
