param([ValidatePattern('^[A-Z]{3}$')][string]$Country='BGD')
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/../.."
try {
    $id=node tools/data/discover.mjs
    if ($LASTEXITCODE) { throw 'Discovery failed' }
    node tools/data/collect.mjs $id $Country
    if ($LASTEXITCODE) { throw 'Incomplete download, previous snapshot preserved' }
    node tools/data/process_who.mjs $id $Country
    if ($LASTEXITCODE) { throw 'Normalization failed' }
    node tools/data/validate_datasets.mjs
    if ($LASTEXITCODE) { throw 'Verification failed' }
} finally { Pop-Location }
