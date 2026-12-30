use std::collections::BTreeMap;

use crate::hyway::HywayItem;

/// Every item of a game and of the wrappings, by phrase. An item given later takes the place of
/// one of the same phrase.
#[derive(Debug, Default, Clone)]
pub struct Items {
    items: Vec<HywayItem>,
    places: BTreeMap<String, usize>,
}

impl Items {
    pub fn get(&self, phrase: &str) -> Option<&HywayItem> {
        self.places.get(phrase).map(|place| &self.items[*place])
    }

    /// The items in the order they were given.
    pub fn iter(&self) -> impl Iterator<Item = &HywayItem> {
        self.items.iter()
    }
}

impl FromIterator<HywayItem> for Items {
    fn from_iter<T: IntoIterator<Item = HywayItem>>(given: T) -> Self {
        let mut items = Self::default();
        for item in given {
            if let Some(place) = items.places.get(&item.phrase) {
                items.items[*place] = item;
            } else {
                items.places.insert(item.phrase.clone(), items.items.len());
                items.items.push(item);
            }
        }
        items
    }
}
