use std::{
    collections::HashMap,
    sync::{Mutex, MutexGuard, PoisonError},
};

use application::{RaidError, RaidRepository};
use domain::Raid;

pub struct InMemoryRaidRepository(Mutex<HashMap<u64, Raid>>);

impl InMemoryRaidRepository {
    pub fn new(raids: impl IntoIterator<Item = Raid>) -> Self {
        Self(Mutex::new(raids.into_iter().map(|r| (r.id(), r)).collect()))
    }

    fn lock(&self) -> MutexGuard<'_, HashMap<u64, Raid>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

impl RaidRepository for InMemoryRaidRepository {
    async fn find(&self, id: u64) -> Option<Raid> {
        self.lock().get(&id).cloned()
    }

    async fn update_atomically(
        &self,
        id: u64,
        change: impl FnOnce(&mut Raid) -> Result<(), RaidError> + Send,
    ) -> Result<Raid, RaidError> {
        let mut raids = self.lock();
        let stored = raids.get_mut(&id).ok_or(RaidError::NotFound)?;
        let mut updated = stored.clone();
        change(&mut updated)?;
        *stored = updated.clone();
        Ok(updated)
    }
}
