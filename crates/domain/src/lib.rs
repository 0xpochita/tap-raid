//! Business rules. Depends on nothing else in the workspace.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Raid {
    id: u64,
    hp: u32,
    max_hp: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AlreadyDefeated;

impl Raid {
    pub fn new(id: u64, max_hp: u32) -> Self {
        Self {
            id,
            hp: max_hp,
            max_hp,
        }
    }

    pub fn id(&self) -> u64 {
        self.id
    }

    pub fn hp(&self) -> u32 {
        self.hp
    }

    pub fn max_hp(&self) -> u32 {
        self.max_hp
    }

    /// One tap deals one damage.
    pub fn tap(&mut self) -> Result<(), AlreadyDefeated> {
        self.hp = self.hp.checked_sub(1).ok_or(AlreadyDefeated)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tap_deals_damage_until_defeated() {
        let mut raid = Raid::new(1, 1);
        assert_eq!(raid.tap(), Ok(()));
        assert_eq!(raid.hp(), 0);
        assert_eq!(raid.tap(), Err(AlreadyDefeated));
    }
}
