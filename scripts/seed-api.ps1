# seed-api.ps1 - Populate Steakz REST API with test data
# Run: .\backend\scripts\seed-api.ps1
# Requires: backend server running on http://localhost:5000

$BASE_URL = "https://steakz-backend-production-bd46.up.railway.app/api"

function Write-Status([string]$sym, [string]$msg) {
    Write-Host "  [$sym] $msg"
}

# ---------------------------------------------------------------------------
# STEP 1 - Login
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "=== STEP 1: Login ==="

$loginBody = '{"email":"admin@steakz.com","password":"adminpassword"}'
$token = $null

try {
    $resp = Invoke-RestMethod -Uri "$BASE_URL/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
    $token = $resp.data.token
    Write-Status "+" "Logged in - token acquired"
} catch {
    $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
    Write-Status "!" "Login failed: $err"
    exit 1
}

$authHeaders = @{ "Authorization" = "Bearer $token" }

# ---------------------------------------------------------------------------
# STEP 2 - Branches
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "=== STEP 2: Branches ==="

$desiredBranches = [ordered]@{
    "Steakz London"     = "London"
    "Steakz Bath"       = "Bath"
    "Steakz Bristol"    = "Bristol"
    "Steakz Manchester" = "Manchester"
    "Steakz Liverpool"  = "Liverpool"
}

$branchIdMap = @{}

try {
    $resp = Invoke-RestMethod -Uri "$BASE_URL/branches" -Method GET -Headers $authHeaders
    foreach ($b in $resp.data) { $branchIdMap[$b.title] = $b.id }
    $n = $branchIdMap.Count
    Write-Status "-" "Found $n existing branch(es)"
} catch {
    $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
    Write-Status "!" "Could not fetch branches: $err"
    exit 1
}

foreach ($title in $desiredBranches.Keys) {
    if ($branchIdMap.ContainsKey($title)) {
        $id = $branchIdMap[$title]
        Write-Status "-" "Skipped '$title' (id=$id)"
    } else {
        $city = $desiredBranches[$title]
        $body = "{`"title`":`"$title`",`"city`":`"$city`"}"
        try {
            $resp = Invoke-RestMethod -Uri "$BASE_URL/branches" -Method POST -Headers $authHeaders -Body $body -ContentType "application/json"
            $branchIdMap[$title] = $resp.data.id
            $id = $resp.data.id
            Write-Status "+" "Created '$title' (id=$id)"
        } catch {
            $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
            Write-Status "!" "Failed '$title': $err"
        }
    }
}

# ---------------------------------------------------------------------------
# STEP 3 - Users
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "=== STEP 3: Users ==="

$existingEmails = @{}
try {
    $resp = Invoke-RestMethod -Uri "$BASE_URL/users" -Method GET -Headers $authHeaders
    foreach ($u in $resp.data) { $existingEmails[$u.email] = $true }
    $n = $existingEmails.Count
    Write-Status "-" "Found $n existing user(s)"
} catch {
    $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
    Write-Status "!" "Could not fetch users: $err - proceeding anyway"
}

$londonId    = $branchIdMap["Steakz London"]
$bathId      = $branchIdMap["Steakz Bath"]
$bristolId   = $branchIdMap["Steakz Bristol"]
$manchesterId = $branchIdMap["Steakz Manchester"]
$liverpoolId = $branchIdMap["Steakz Liverpool"]

$desiredUsers = @(
    # HQ
    @{ email = "hq1@steakz.com";      password = "hq111"; role = "HQ_MANAGER" },
    # Waiters
    @{ email = "waiter1@steakz.com";  password = "w111"; role = "WAITER";           branchId = $londonId },
    @{ email = "waiter2@steakz.com";  password = "w222"; role = "WAITER";           branchId = $bathId   },
    # Cashiers
    @{ email = "cashier1@steakz.com"; password = "c111"; role = "CASHIER_CUSTOMER"; branchId = $londonId },
    @{ email = "cashier2@steakz.com"; password = "c222"; role = "CASHIER_CUSTOMER"; branchId = $bathId   },
    # Branch Managers
    @{ email = "bm1@steakz.com"; password = "bm111"; role = "BRANCH_MANAGER"; branchId = $londonId },
    @{ email = "bm2@steakz.com"; password = "bm222"; role = "BRANCH_MANAGER"; branchId = $bathId   },
    @{ email = "bm3@steakz.com"; password = "bm333"; role = "BRANCH_MANAGER"; branchId = $bristolId },
    @{ email = "bm4@steakz.com"; password = "bm444"; role = "BRANCH_MANAGER"; branchId = $manchesterId },
    @{ email = "bm5@steakz.com"; password = "bm555"; role = "BRANCH_MANAGER"; branchId = $liverpoolId }
)

foreach ($user in $desiredUsers) {
    $email = $user.email
    if ($existingEmails.ContainsKey($email)) {
        Write-Status "-" "Skipped '$email'"
        continue
    }
    $body = $user | ConvertTo-Json -Depth 5
    try {
        $resp = Invoke-RestMethod -Uri "$BASE_URL/users" -Method POST -Headers $authHeaders -Body $body -ContentType "application/json"
        $role = $resp.data.role
        $bid  = $resp.data.branchId
        $em   = $resp.data.email
        Write-Status "+" "Created '$em' (role=$role, branchId=$bid)"
    } catch {
        $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        $parsed = $null; try { $parsed = $err | ConvertFrom-Json } catch {}
        if ($parsed -and $parsed.error -eq "User already exists") {
            Write-Status "-" "Skipped '$email' (already exists)"
        } else {
            Write-Status "!" "Failed '$email': $err"
        }
    }
}

# ---------------------------------------------------------------------------
# STEP 4 - Menu Items
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "=== STEP 4: Menu Items ==="

$L  = $branchIdMap["Steakz London"]
$Ba = $branchIdMap["Steakz Bath"]
$Br = $branchIdMap["Steakz Bristol"]
$Ma = $branchIdMap["Steakz Manchester"]
$Li = $branchIdMap["Steakz Liverpool"]

# Full menu - all 5 branches, all 5 categories, minimum 5 items each.
# London + Bath share flagship steaks for cross-branch filter testing.
$desiredMenu = @(
    # ── London (8 items: Starters, Mains x3, Sides x2, Desserts, Drinks) ────
    @{ name = "Prawn Cocktail";       description = "Classic king prawns in Marie Rose sauce on a bed of crisp iceberg lettuce.";               price = 11.50; category = "Starters"; branchId = $L  },
    @{ name = "Tomahawk Ribeye";      description = "1kg of premium marbled ribeye on the bone, flame-grilled and served with garlic butter.";  price = 85.00; category = "Mains";    branchId = $L  },
    @{ name = "Fillet Mignon";        description = "250g of our most tender cut, melt-in-the-mouth texture, served with a red wine reduction."; price = 38.00; category = "Mains";    branchId = $L  },
    @{ name = "New York Strip";       description = "350g classic cut with a deep beefy flavour and a perfectly seared fat cap.";               price = 34.50; category = "Mains";    branchId = $L  },
    @{ name = "Truffle Mac & Cheese"; description = "Baked macaroni pasta in a rich three-cheese sauce, infused with black truffle oil.";       price =  8.50; category = "Sides";    branchId = $L  },
    @{ name = "Triple Cooked Chips";  description = "Thick-cut Maris Piper potatoes cooked three times for a crispy shell and fluffy centre.";  price =  5.00; category = "Sides";    branchId = $L  },
    @{ name = "Sticky Toffee Pudding"; description = "Warm date sponge soaked in hot butterscotch toffee sauce, served with clotted cream.";   price =  8.50; category = "Desserts"; branchId = $L  },
    @{ name = "Malbec Reserve";       description = "A deep, full-bodied Argentinian red wine - the ultimate pairing for any steak.";           price =  9.50; category = "Drinks";   branchId = $L  },

    # ── Bath (7 items: Starters x2, Mains x2, Sides, Desserts, Drinks) ───────
    @{ name = "Crispy Calamari";      description = "Lightly battered peppered squid served with a side of citrus garlic aioli.";               price = 12.00; category = "Starters"; branchId = $Ba },
    @{ name = "Bone Marrow";          description = "Slow-roasted split bone marrow with toasted sourdough soldiers and parsley gremolata.";    price =  9.50; category = "Starters"; branchId = $Ba },
    @{ name = "Tomahawk Ribeye";      description = "1kg of premium marbled ribeye on the bone, flame-grilled and served with garlic butter.";  price = 85.00; category = "Mains";    branchId = $Ba },
    @{ name = "Fillet Mignon";        description = "250g of our most tender cut, melt-in-the-mouth texture, served with a red wine reduction."; price = 38.00; category = "Mains";    branchId = $Ba },
    @{ name = "Creamed Spinach";      description = "Fresh baby spinach leaves folded into a rich, seasoned nutmeg cream sauce.";               price =  6.00; category = "Sides";    branchId = $Ba },
    @{ name = "Sticky Toffee Pudding"; description = "Warm date sponge soaked in hot butterscotch toffee sauce, served with clotted cream.";   price =  8.50; category = "Desserts"; branchId = $Ba },
    @{ name = "House Red Wine";       description = "A smooth and fruity house Shiraz - pairs beautifully with any cut.";                       price =  8.00; category = "Drinks";   branchId = $Ba },

    # ── Bristol (6 items: Starters, Mains, Sides x2, Desserts, Drinks) ──────
    @{ name = "Prawn Cocktail";       description = "Classic king prawns in Marie Rose sauce on a bed of crisp iceberg lettuce.";               price = 11.50; category = "Starters"; branchId = $Br },
    @{ name = "New York Strip";       description = "350g classic cut with a deep beefy flavour and a perfectly seared fat cap.";               price = 34.50; category = "Mains";    branchId = $Br },
    @{ name = "Creamed Spinach";      description = "Fresh baby spinach leaves folded into a rich, seasoned nutmeg cream sauce.";               price =  6.00; category = "Sides";    branchId = $Br },
    @{ name = "Onion Rings";          description = "Beer-battered white onion rings, golden and crispy with a smoky dipping sauce.";           price =  4.50; category = "Sides";    branchId = $Br },
    @{ name = "Lava Chocolate Cake";  description = "Warm chocolate cake with a molten centre, served with a scoop of vanilla bean ice cream."; price =  9.00; category = "Desserts"; branchId = $Br },
    @{ name = "Espresso";             description = "A rich double espresso made with our signature house blend beans.";                        price =  3.50; category = "Drinks";   branchId = $Br },

    # ── Manchester (6 items: Starters, Mains, Sides x2, Desserts, Drinks) ───
    @{ name = "Bone Marrow";          description = "Slow-roasted split bone marrow with toasted sourdough soldiers and parsley gremolata.";    price =  9.50; category = "Starters"; branchId = $Ma },
    @{ name = "Ribeye 8oz";           description = "A classic 8oz ribeye, naturally marbled and full of deep beefy flavour, cooked to order."; price = 32.00; category = "Mains";    branchId = $Ma },
    @{ name = "Truffle Mac & Cheese"; description = "Baked macaroni pasta in a rich three-cheese sauce, infused with black truffle oil.";       price =  8.50; category = "Sides";    branchId = $Ma },
    @{ name = "Onion Rings";          description = "Beer-battered white onion rings, golden and crispy with a smoky dipping sauce.";           price =  4.50; category = "Sides";    branchId = $Ma },
    @{ name = "New York Cheesecake";  description = "Baked vanilla cheesecake on a digestive biscuit base with a warm mixed berry coulis.";     price =  9.00; category = "Desserts"; branchId = $Ma },
    @{ name = "Malbec Reserve";       description = "A deep, full-bodied Argentinian red wine - the ultimate pairing for any steak.";           price =  9.50; category = "Drinks";   branchId = $Ma },

    # ── Liverpool (6 items: Starters, Mains, Sides, Desserts, Drinks x2) ────
    @{ name = "Crispy Calamari";      description = "Lightly battered peppered squid served with a side of citrus garlic aioli.";               price = 12.00; category = "Starters"; branchId = $Li },
    @{ name = "Ribeye 8oz";           description = "A classic 8oz ribeye, naturally marbled and full of deep beefy flavour, cooked to order."; price = 32.00; category = "Mains";    branchId = $Li },
    @{ name = "Triple Cooked Chips";  description = "Thick-cut Maris Piper potatoes cooked three times for a crispy shell and fluffy centre.";  price =  5.00; category = "Sides";    branchId = $Li },
    @{ name = "Lava Chocolate Cake";  description = "Warm chocolate cake with a molten centre, served with a scoop of vanilla bean ice cream."; price =  9.00; category = "Desserts"; branchId = $Li },
    @{ name = "Malbec Reserve";       description = "A deep, full-bodied Argentinian red wine - the ultimate pairing for any steak.";           price =  9.50; category = "Drinks";   branchId = $Li },
    @{ name = "House Red Wine";       description = "A smooth and fruity house Shiraz - pairs beautifully with any cut.";                       price =  8.00; category = "Drinks";   branchId = $Li }
)

$existingMenuKeys = @{}
try {
    $resp = Invoke-RestMethod -Uri "$BASE_URL/menu" -Method GET -Headers $authHeaders
    foreach ($item in $resp.data) {
        $k = $item.name + "|" + $item.branchId
        $existingMenuKeys[$k] = $true
    }
    $n = $existingMenuKeys.Count
    Write-Status "-" "Found $n existing menu item(s)"
} catch {
    $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
    Write-Status "!" "Could not fetch menu: $err - proceeding anyway"
}

foreach ($item in $desiredMenu) {
    $itemName = $item.name
    $itemBranchId = $item.branchId
    $key = $itemName + "|" + $itemBranchId
    if ($existingMenuKeys.ContainsKey($key)) {
        Write-Status "-" "Skipped '$itemName' @ branchId=$itemBranchId"
        continue
    }
    $body = $item | ConvertTo-Json -Depth 5
    try {
        $resp = Invoke-RestMethod -Uri "$BASE_URL/menu" -Method POST -Headers $authHeaders -Body $body -ContentType "application/json"
        $rName = $resp.data.name
        $rId   = $resp.data.id
        $rBid  = $resp.data.branchId
        Write-Status "+" "Created '$rName' (id=$rId, branchId=$rBid)"
    } catch {
        $err = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        Write-Status "!" "Failed '$itemName' (branchId=$itemBranchId) - $err"
    }
}

Write-Host ""
Write-Host "=== Done ==="
