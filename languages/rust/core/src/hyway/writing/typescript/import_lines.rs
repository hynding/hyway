use std::collections::BTreeMap;

use crate::hyway::writing::used_imports::UsedImport;

fn specifier(used: &UsedImport) -> String {
    if used.name == used.local {
        used.name.clone()
    } else {
        format!("{} as {}", used.name, used.local)
    }
}

/// One import line per module the uses come from, in the order of the modules. `keyword` is
/// `import`, or `import type` for types.
pub fn import_lines<'u>(
    uses: impl IntoIterator<Item = &'u UsedImport>,
    keyword: &str,
) -> Vec<String> {
    let mut modules: BTreeMap<&str, Vec<String>> = BTreeMap::new();
    for used in uses {
        let names = modules.entry(&used.module).or_default();
        names.push(specifier(used));
    }
    modules
        .into_iter()
        .map(|(module, names)| format!("{keyword} {{ {} }} from \"{module}\";", names.join(", ")))
        .collect()
}
