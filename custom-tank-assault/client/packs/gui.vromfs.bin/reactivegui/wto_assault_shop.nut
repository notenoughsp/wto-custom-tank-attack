// Assault (Custom) shop: a movable, collapsible HUD panel (top left by default).
// Kills earn wtoPoints; buying an ally fires a spare shortcut that the mission logic listens to
// (playerShortcutPressed) and turns into one allied AI unit at our base.
// Hold Alt for the mouse cursor, drag the panel by its title bar.
from "%rGui/globals/ui_library.nut" import *
from "mission" import get_local_mplayer
from "nestdb" import ndbRead, ndbExists
from "%globalScripts/controls/shortcutActions.nut" import toggleShortcut

const wtoMODE_NAME = "tank_assault_pve_custom"
const wtoPOINTS_PER_KILL = 1
// ally types: shortcut ids must match the mission logic (pve_logic_custom_template.blk)
let wtoALLIES = [
  { id = "mbt", label = "MBT", cost = 8, shortcut = "ID_SHIP_FULL_STOP" }
  { id = "light", label = "Light tank", cost = 4, shortcut = "ID_SHIP_TORPEDO_SIGHT" }
  { id = "aa", label = "AA tank", cost = 5, shortcut = "ID_SHIP_TOGGLE_GUNNERS" }
  { id = "air", label = "Attack plane", cost = 6, shortcut = "ID_SHIP_WEAPON_TORPEDOES" }
]

let wtoSpent = Watched(0)
let wtoBought = Watched(0)
let wtoIsCollapsed = Watched(false)
// short cooldown after a purchase so one click can't be counted twice by the mission
const wtoBUY_COOLDOWN = 3
let wtoOnCooldown = Watched(false)
let wtoEndCooldown = @() wtoOnCooldown.set(false)
let wtoPanelPos = Watched([hdpx(24), hdpx(140)])
local wtoSessionId = null

// every line goes to the game log (.clog) with this prefix, so a test run can be read back
let wtoLog = @(msg) print($"[WTO SHOP] {msg}\n")

function wtoActiveBattle() {
  if (!ndbExists(["wto", "activeBattle"]))
    return null
  return ndbRead(["wto", "activeBattle"])
}

// purchases belong to one battle; a new session starts from zero
function wtoSyncSession(battle) {
  let id = battle?.sessionId
  if (id == wtoSessionId)
    return
  wtoSessionId = id
  wtoSpent.set(0)
  wtoBought.set(0)
  wtoLog($"session {id} mode {battle?.modeName}")
}

// enemies are mission AI, so count the scoreboard's AI kills too (player__kills only has player kills)
let wtoOwnKills = Watched(0)
function wtoPollKills() {
  let p = get_local_mplayer()
  let aiKills = p?.aiTotalKills ?? ((p?.aiKills ?? 0) + (p?.aiGroundKills ?? 0) + (p?.aiNavalKills ?? 0))
  let total = (p?.kills ?? 0) + aiKills
  if (total != wtoOwnKills.get())
    wtoLog($"kills {wtoOwnKills.get()} -> {total} (player {p?.kills} ai {p?.aiKills} aiGround {p?.aiGroundKills} aiTotal {p?.aiTotalKills})")
  wtoOwnKills.set(total)
}
gui_scene.setInterval(1, wtoPollKills)
let wtoPoints = Computed(@() wtoOwnKills.get() * wtoPOINTS_PER_KILL - wtoSpent.get())

let wtoTextColor = Color(230, 230, 230, 255)
let wtoDimColor = Color(160, 160, 160, 255)
let wtoAccentColor = Color(255, 205, 90, 255)

let wtoMkText = @(wtoStr, wtoCol = wtoTextColor) { rendObj = ROBJ_TEXT, text = wtoStr, color = wtoCol }

let wtoMkButton = @(wtoStr, wtoAction, wtoEnabled) watchElemState(@(sf) {
  behavior = Behaviors.Button
  rendObj = ROBJ_SOLID
  padding = [hdpx(4), hdpx(10)]
  color = !wtoEnabled ? Color(40, 40, 40, 200)
    : (sf & S_ACTIVE) ? Color(90, 120, 70, 230)
    : (sf & S_HOVER) ? Color(80, 105, 60, 230)
    : Color(60, 80, 45, 220)
  onClick = wtoEnabled ? wtoAction : null
  children = wtoMkText(wtoStr, wtoEnabled ? wtoTextColor : wtoDimColor)
})

function wtoBuyAlly(ally) {
  if (wtoPoints.get() < ally.cost || wtoOnCooldown.get()) {
    wtoLog($"buy {ally.id} refused: points {wtoPoints.get()} cost {ally.cost} cooldown {wtoOnCooldown.get()}")
    return
  }
  wtoOnCooldown.set(true)
  gui_scene.resetTimeout(wtoBUY_COOLDOWN, wtoEndCooldown)
  wtoSpent.set(wtoSpent.get() + ally.cost)
  wtoBought.set(wtoBought.get() + 1)
  toggleShortcut(ally.shortcut)
  wtoLog($"bought {ally.id} via {ally.shortcut}, points left {wtoPoints.get()}, bought total {wtoBought.get()}")
}

let wtoHeader = @() {
  watch = [wtoPoints, wtoIsCollapsed]
  size = [flex(), SIZE_TO_CONTENT]
  flow = FLOW_HORIZONTAL
  gap = hdpx(10)
  valign = ALIGN_CENTER
  padding = [hdpx(4), hdpx(8)]
  rendObj = ROBJ_SOLID
  color = Color(25, 30, 25, 230)
  children = [
    wtoMkText("Assault Shop")
    { size = [flex(), 0] }
    wtoMkText($"{wtoPoints.get()} pts", wtoAccentColor)
    wtoMkButton(wtoIsCollapsed.get() ? "+" : "-", @() wtoIsCollapsed.set(!wtoIsCollapsed.get()), true)
  ]
}

let wtoBody = @() {
  watch = [wtoPoints, wtoBought, wtoIsCollapsed, wtoOnCooldown]
  flow = FLOW_VERTICAL
  gap = hdpx(6)
  padding = [hdpx(6), hdpx(8)]
  children = wtoIsCollapsed.get() ? null : [
    wtoMkText($"{wtoPOINTS_PER_KILL} pt per kill", wtoDimColor)
    wtoMkText("Allies spawn at your base:", wtoDimColor)
  ].extend(wtoALLIES.map(@(a) wtoMkButton($"{a.label} ({a.cost} pts)", @() wtoBuyAlly(a), wtoPoints.get() >= a.cost && !wtoOnCooldown.get()))).append(
    wtoMkText($"Allies bought: {wtoBought.get()}", wtoDimColor)
  )
}

function wtoShopPanel() {
  let battle = wtoActiveBattle()
  if (battle?.modeName != wtoMODE_NAME)
    return { watch = [] }
  wtoSyncSession(battle)
  return {
    watch = wtoPanelPos
    pos = wtoPanelPos.get()
    minWidth = hdpx(260)
    rendObj = ROBJ_SOLID
    color = Color(15, 18, 15, 170)
    flow = FLOW_VERTICAL
    behavior = Behaviors.MoveResize
    moveResizeModes = MR_AREA
    function onMoveResize(dx, dy, _dw, _dh) {
      let [x, y] = wtoPanelPos.get()
      wtoPanelPos.set([x + dx, y + dy])
      return { pos = wtoPanelPos.get() }
    }
    children = [wtoHeader, wtoBody]
  }
}

return wtoShopPanel
