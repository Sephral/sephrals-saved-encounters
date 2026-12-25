# Sephral’s Saved Encounters: Manual

Saved Encounters is a tool for the GM. Players never see its windows, its encounters or its map pins.

## Saving an encounter

1. Put the monsters on a map the way they should stand and select them (drag a box or Shift and click).
2. Click *Save selected tokens as an encounter* in the token controls on the left, or *Save selected tokens* in the encounters window. Or click *Save as encounter* in the token HUD (right click a token): it saves everything selected when the HUD's token is part of the selection, otherwise just that token.
3. In the window that opens:
   * **Name** and **Folder.** Encounters live in the journal folder *Encounters*. Choose one of its subfolders or *New folder…* to make one.
   * **Monsters.** One line per actor with the number of saved tokens. In *How many* you can type a number or a dice formula such as `1d4+1` (`1W4+1` works too, the German window shows it that way). It is rolled every time you place the encounter. Empty places the tokens as saved. Unique characters (tokens linked to their actor, like a named villain) get no count: they are placed once, see [Unique characters](#unique-characters).
   * **Drop actors** from the actor sidebar or a compendium onto the monster list to add them. They join their group or start a new one and take a free square next to the others.
   * **Loot.** Drop a roll table here.
   * **Notes** for yourself: tactics, treasure, what happens when the fight turns.
   * **Keep the changes on these tokens** only appears when some selected tokens were changed in play, for example lost hit points. Without the tick every placement starts with fresh monsters. The contents of an Item Piles chest are such changes too: tick the box to place the chest with its treasure.
4. *Save.*

What is kept per token: its formation in grid squares, name, picture, size, facing, hidden state, disposition, elevation, vision and light, and everything else on the token except its position and the scene. Token Attacher's list of the tiles and walls attached on the old map is left out, since those belong to that map. Encounters made on a map with 100 pixel squares fit a map with 140 pixel squares the same way.

## The encounters window

Open it with *Saved encounters* in the token controls, the button *Saved Encounters* above the journal sidebar, a key you choose in Foundry's key settings or the settings of the module. It lists every encounter of the world by folder, with a search field on top.

| Button | Does |
| --- | --- |
| **Place** | The monsters follow the mouse over the map. A click sets them down, snapped to the grid. Q and E turn the group (see [Turning the group](#turning-the-group)), hold Shift for no snapping, right click or Esc to cancel. The window gets out of the way while you place. |
| **Place and fight** | The same, then the monsters join the fight on this scene (a new one when there is none) and roll initiative. With *The heroes join the fight* the visible tokens of the player characters on the scene join as well and roll themselves. Group, party and loot actors and Item Piles piles are placed but stay out of the fight. If the system cannot roll initiative, the monsters still join and a warning says so. A unique character that already stands on the scene is not placed again and does not join the fight. |
| Pin | Puts a pin for the encounter on the map where you click. |
| At the pin | Places the encounter around its pin on the viewed scene, without asking for the spot. |
| Place again | Removes the monsters of the last placement and sets the encounter up fresh at the same spot with the same counts and facing. Handy when a fight should start over. |
| Remove | Takes the monsters of the last placement off the map. |
| Turn left, turn right | Turn the group 90° for the next placement and the pin, without placing it. |
| Loot | Rolls the loot table of the encounter. With Sephral’s Loot Ledger active it opens the Loot Ledger's preview, so the loot goes straight into the party's loot table. Without it the table is drawn into the chat, and the loot section of the editor says so. |
| Edit, open, delete | Edit opens the window from saving. Open shows the journal entry. Delete removes the encounter and its pins, monsters already on a map stay. |

**Drag onto the map.** Drag an encounter by its row (its pictures show the grab hand) onto the map and it stands where you drop it, with the counts rolled, the remembered facing, the grid snap and the same rules as *Place*. Hold Shift while you drop to switch the grid snap off. There is no ghost while you drag, the browser does not let the map follow a drag, so use *Place* when you want to see the group first. Only GMs can drop encounters.

Two switches on top: *Place hidden* places every monster hidden from the players, *The heroes join the fight* is described above. Both are also in the module settings.

Counts are rolled when you click *Place* (before you choose the spot), so the preview shows how many monsters come. Extra monsters beyond the saved ones look like the first saved token of their kind and take the nearest free squares.

The group always stays inside the scene: placed at an edge, it moves in until every monster stands on the map. On a square grid the formation moves as one and keeps its shape. On hex grids, and for encounters saved on a hex or gridless map, every monster snaps to its own cell, and one whose cell is taken moves to the nearest free one.

On Foundry 14 the monsters are placed on the level you look at, at the same height above its floor as when you saved them.

## Turning the group

While the monsters follow the mouse, **Q** turns the whole group 90° to the left and **E** 90° to the right, around the middle of the group. Ctrl or Shift and the mouse wheel turn it too, the plain wheel still zooms. The preview shows the new formation at once, and the hint at the bottom names the keys. Other keys can be set in Foundry's key settings under Saved Encounters. Outside of placing, Q and E keep doing what Foundry does with them.

* Only the positions turn. Each token keeps its picture, its facing and its size, so portrait tokens stay upright. A token wider than tall, like a 2x1 cart, keeps its width and takes the nearest free cells.
* On a square grid the turned group keeps its shape in whole squares. A quarter turn does not line up with hexes, so on a hex grid every monster takes the hex nearest to its turned spot, and one whose hex is taken moves to the nearest free one. On a gridless scene the group turns as it is.
* The encounter remembers the facing it was placed with last. The next preview starts with it, and placing at the pin, Alt and a double click on the pin and `api.place` with a spot use it too. The two arrows in the encounters window turn the remembered facing without placing, and a note under the encounter says how far it is turned. *Place again* uses the facing of the last placement.
* An encounter in a compendium turns in the preview but does not remember its facing.

## Unique characters

A token linked to its actor is a unique character, like a named villain or an NPC the party knows. All its tokens share the one actor, so a second token would share the hit points of the first. Saved Encounters places a unique character at most once per scene:

* A count never adds a second token of it.
* When it already stands on the scene, placed earlier or put there by hand, it is left out and a notice names it. Unlinked monsters are placed as often as the encounter says.
* *Place again* takes the monsters of the last placement off the map first, so a unique character from that placement comes back.
* *Place and fight* leaves a unique character that already stands on the scene where it is and does not add it to the fight. The notice says so. Add its token to the fight by hand if it joins in.

This holds for every way of placing: the buttons, the journal menu, at the pin, Alt and double click on a pin, and `api.place`. Tokens of the same actor that are not linked to it do not count.

## Monsters from compendiums

Tokens on a map always belong to an actor in the world. Saved Encounters remembers that actor and, when it came from a compendium, that compendium actor too. When you place an encounter:

1. The world actor is used when it still exists.
2. Otherwise an actor imported earlier from the same compendium actor is used, if it still has that monster's name. Homebrew variants you made from it (a *Skeletal Archer* from the *Skeleton*) carry the same source and are left alone.
3. Otherwise the compendium actor is imported once into the actor folder *Encounter monsters* and used from then on.
4. As a last resort, for encounters brought from another world, an actor with the same name and type.

Actors that cannot be found are named in a warning and left out.

## Map pins

A pin marks where an encounter waits. Only you see it: players never see pins of journal entries they cannot open. Pins show on the map when the journal notes are visible (the notes layer or Foundry's *Toggle Journal Notes*).

* Double click a pin: the encounter's journal entry opens. Its menu (the three dots in the title bar) now has *Place at the pin on this scene*.
* Alt and a double click on a pin: the encounter is placed around the pin at once.

The setting *Name on the map pin* writes the encounter's name below the pin.

## The journal entry

Each encounter is a journal entry that only GMs can see. Its first page lists the monsters, the counts, the loot table and the notes, and is written again whenever you save the encounter. You can add your own pages, they stay as they are. The menu of the journal entry (three dots in the title bar) offers place, place and fight, place at the pin, pin, place again and edit.

Because encounters are journal entries, you can move them into a journal compendium and use them in another world, or ship them in an adventure. An encounter opened from a compendium can be placed directly from its journal menu. To pin or edit it, import it into the world first.

## Difficulty and XP budget

In D&D 5e and Pathfinder 2e an encounter shows how hard it is for your party, as a badge such as *Moderate · 625 XP* with a color per level (grey trivial, green low or easy, yellow moderate or medium, orange high, hard or severe, red extreme or deadly, purple over the budget). The badge is in the encounters window, in the save window, and in the hint while you place a group. In the hint it rates exactly the group that was rolled. Hover the badge for the low end, the average and the high end, click it for the whole calculation: party, XP of every creature, count, thresholds, and the multiplier of the 2014 rules. Other systems show nothing. Only GMs see it, and it can be switched off with *Show difficulty* (see Settings).

**The party.** D&D uses the player characters of the primary party (the party group actor marked in D&D 5e), else the player characters owned by players who are not GMs. Pathfinder 2e uses the characters of its party actor, else the player characters. Level is the average of their levels, rounded. In the calculation window you can type a level and a size that win over what was found (empty means automatic). They are the settings *Party level for the difficulty* and *Party size for the difficulty*. Without any party the badge shows only the XP and the window asks for level and size.

**D&D rules.** The XP of a creature is the one the system shows on the monster, from its challenge rating. The rules follow the setting *Encounter rules (D&D)*: automatic takes the rules version of the world.

* 2024: the XP of all creatures against the XP budget per character level (Low, Moderate, High), times the party size. The encounter counts as the lowest budget it fits in, more than High is *Over budget*. The table is the one D&D 5e ships.
* 2014: the thresholds Easy, Medium, Hard and Deadly per level, times the party size. The XP of all monsters is multiplied by 1, 1.5, 2, 2.5, 3 or 4 for 1, 2, 3 to 6, 7 to 10, 11 to 14 or 15 and more monsters. A party of fewer than 3 takes the next higher multiplier, a party of 6 or more the next lower. The highest threshold the adjusted XP reaches counts, below Easy is Trivial. The badge shows the adjusted XP, so it matches the thresholds. The window shows the plain XP, the multiplier and the adjusted XP.

**Pathfinder 2e rules.** A creature gives XP by its level minus the party level: 10, 15, 20, 30, 40, 60, 80, 120 and 160 for minus 4 up to plus 4. Lower than minus 4 gives no XP. Higher than plus 4 has no XP in the rules: it counts as 160, the window warns and the encounter counts as over budget. A simple hazard is worth a fifth of a creature of its level, a complex hazard as much as a creature. The budget for 4 characters is Trivial 40, Low 60, Moderate 80, Severe 120 and Extreme 160. Each character more or fewer changes it by 10, 15, 20, 30 and 40. The encounter counts as the lowest budget it fits in.

**Count formulas.** A group with a formula such as `1d4+1` is rated at the average (3.5 creatures), and at the lowest and the highest count the formula can roll. Dice, numbers, brackets, plus, minus, times, divide and keep or drop dice (`4d6kh3`) are read, anything else keeps the saved count. When the lowest and highest end differ in difficulty, the tooltip, the range line in the save window and the calculation window show it. A group of a unique character counts once. Monsters whose actor cannot be found, or that have no challenge rating or level, are listed with a warning and count as 0 XP.

## Settings

| Setting | Scope | Does |
| --- | --- | --- |
| Module language | This device | Like Foundry, English or German |
| Look | This device | Signature (warm paper) or Foundry (dark) for the windows |
| Place hidden | This device | Placed monsters start hidden |
| The heroes join the fight | This device | Place and fight adds the visible player character tokens |
| Name on the map pin | World | The pin shows the encounter's name |
| Show difficulty | This device | The difficulty badge in the encounters window, the save window and the placement hint (default on, GMs only, D&D 5e and Pathfinder 2e) |
| Encounter rules (D&D) | World | Automatic, 2024 rules (XP budget) or 2014 rules (thresholds and multiplier), D&D 5e only |
| Party level for the difficulty | World | 0 takes the level from the party, any other number is used instead |
| Party size for the difficulty | World | 0 counts the party members, any other number is used instead |
| Open encounters | GM | Opens the encounters window |
| Run self test | GM | See below |
| Save debug file | GM | See below |

## Keys

Two keys have no default, set them in Foundry's key settings under Saved Encounters: *Save the selected tokens as an encounter* and *Open the saved encounters*. *Turn the group left while placing* (Q) and *Turn the group right while placing* (E) only act while a group follows the mouse, see [Turning the group](#turning-the-group).

## Tips

The encounters window shows one quiet tip at a time about a feature you have not used yet (*Did you know?*), with *Show me*, *Next tip*, *Hide this tip* and *No tips*. Tips are kept in the browser per world. The client setting *Show tips* switches them off. The sample windows list all tips.

## Self test

*Run self test* in the module settings checks what placing needs in Foundry: grid snapping, the conversion between screen and map, initiative, compendium import, dialogs, drag and drop, the storage, every saved encounter, and a test placement on the viewed scene, and in D&D 5e and Pathfinder 2e that the party and the XP tables the difficulty reads are there. The result comes as a notification and a chat message only you see, with the Foundry version the module was verified with. After a Foundry update you get a one time notice to run it.

## Module tools

When Sephral's modules bring more than two tools, one button in the token controls on the left collects them: *Sephral’s Module Tools* (grid icon). A click opens a small window that lists every tool by name, sorted into categories. With many modules it has a tab for each category, a search and the tools used last. It only shows what this user may use.

The star behind a name keeps a tool in the bar, right below the button, and another click takes it out again. Every user decides this for themselves. Until then a few tools are chosen. Switches that show a state, for example a running recording, always stay in the bar, and so do the buttons of all other modules.

Arrow keys move through the list, Enter opens a tool and Escape closes the window. With one or two tools there is no such button, and the modules keep their own buttons in the bar.

## Debug file

For bug reports, the GM saves one file about all of Sephral’s modules in this world: `Save debug file` in the module settings, or `Save Debug File (Sephral’s Modules)` in the context menu of a chat message. It holds the versions of Foundry, the system and the active modules, the settings of the modules and what they recorded, for Saved Encounters the number of encounters with their groups and counts, the last placements, the number of pins, the viewed scene and its grid, and the recent saves, placements, fights and pins. Notes and token data are left out. Macros call `game.modules.get("sephrals-saved-encounters").api.saveDebugFile()`.

It starts with a short summary and also lists where the world runs, the errors and warnings of the session from every source and the core and system settings the module depends on. The file contains chat text, whispers and error messages. Check it before you share it.

## Sephral’s Modules

The first button in the module settings, *Sephral’s Modules* (GMs only), opens one window for all of Sephral's modules in the world: the version, self test, settings, manual and demo video of each, a button that switches on an installed module that is off (Foundry then reloads the world for everyone), and the debug file. Below, *More from Sephral* lists other modules that fit the game system of the world, shown only after a click, each with its demo video and an *Install* button. Foundry installs modules only on its setup screen, so the button copies the module's link (manifest URL) and shows the steps with a short clip. When the GM launches the world again, the window opens once with the new module and its *Enable* button. The list is part of the module. Only a video you start is loaded, from the module page on GitHub. If the GM agreed to the usage statistics, the window also counts how it is used: opened, the other modules shown, a video or install link of one of them, a module installed or switched on from it. It never records which module.

## Storage

* Every encounter is a journal entry in the folder *Encounters*, visible to GMs only. Back up the world, or put the entries into a compendium, to keep them.
* Monsters imported from compendiums land in the actor folder *Encounter monsters*.
* The last placement of each encounter (scene, spot, tokens, counts and facing) is kept in a hidden world setting, so *Place again* and *Remove* work after a reload.
* The remembered facing of an encounter is the flag `turns` on its journal entry: quarter turns to the right, 0 to 3.
* Map pins are journal notes on their scene.
* The difficulty is never stored: it is worked out from the encounter and the actors whenever it is shown. Only the party override and the rules choice are settings.

## Macro API

`game.modules.get("sephrals-saved-encounters").api` offers:

| Function | What it does |
| --- | --- |
| `open()` | Opens the encounters window (GM) |
| `saveSelected()` | Opens the save window for the selected tokens (GM) |
| `edit(entry)` | Opens the save window of an encounter |
| `encounters()` | All encounters of the world (journal entries) |
| `encounterOf(entry)` | The monsters, counts and notes of an encounter, or `null` |
| `place(entry, options)` | Places an encounter (the journal entry or its UUID). Options: `combat`, `center: {x, y}` to place there without asking, `scene`, `counts`, `hidden`, `multiply` (places the group that many times over, linked actors stay single), `turns` (quarter turns to the right, negative to the left, the remembered facing when left out). Returns the created tokens. Unique characters already on the scene are left out |
| `facing(entry)` | The remembered facing of an encounter: quarter turns to the right, 0 to 3 |
| `turn(entry, delta)` | Turns the remembered facing by quarter turns (1 right, -1 left) and returns the new facing |
| `turnPreview(delta)` | Turns the group that follows the mouse right now. `false` when none does |
| `placeAtPin(entry)` | Places an encounter at its pin on the viewed scene |
| `placePin(entry)` | Puts a pin on the map where the GM clicks |
| `removePlaced(entry)` | Removes the tokens of the last placement |
| `placeAgain(entry)` | Removes them and places the encounter again at the same spot |
| `lastPlacement(uuid)` | The scene, spot, tokens and counts of the last placement, or `null` |
| `difficulty(entry, options)` | The difficulty of an encounter (journal entry, UUID or encounter data): XP and level at the lowest, the average and the highest count (`scenarios.low`, `.avg`, `.high`), the creature rows, the thresholds, the party used (`partyInfo`) and warnings. Options: `counts` (fixed counts per group key), `ruleset` (`dnd2024`, `dnd2014` or `pf2e`), `party` (`{level, size}`). Resolves to `null` in other systems |
| `openDifficulty(entry)` | Opens the calculation window of an encounter (GM) |
| `rollLoot(entry)` | Rolls the loot table of an encounter |
| `cancel()` | Stops a running placement |
| `samples()` | The list of sample windows (the encounters window, the editor, the journal page, the placement hints, the difficulty windows, the delete question) filled with made-up encounters; each entry has `id`, `label` and `open()`. Nothing is saved, no token, pin or fight is made and the map stays as it is. The translator of Sephral’s modules uses it |
| `runSelfTest()` | Runs the self test (GM) |
| `saveDebugFile()` | Saves the debug file (GM) |

## Usage statistics

The module can take part in a small usage report shared by all of Sephral’s modules. Nothing is counted or sent until the GM agrees: shortly after the world starts, the active GM is asked, and the question comes back at every start until there is an answer. The answer counts for all of Sephral’s modules in the world. *Share usage statistics* in the module settings turns the report on or off at any time, and *Manage statistics* below it shows what the report contains right now.

With the GM’s consent only the active GM’s browser counts, and it sends at most one report a day. The counts are kept in a hidden world setting, so all browsers and computers of the GM count together, and turning the statistics off deletes them. A copy of a world gets its own world ID. The question lists everything the report contains, from the Foundry version to a random world ID. For Saved Encounters it holds:

* on how many of the last 30 days the module was used
* how often the GM saves an encounter, places one, places and fights, sets a pin, places at a pin, places again, removes placed monsters, drops actors into an encounter and rolls loot
* the settings *Look*, *Place hidden*, *The heroes join the fight* and *Name on the map pin* (only the chosen option)
* where errors occur in the module code: file, line, error type and whether the error arose in the module itself, in Foundry, in the game system or in another module, never the error message or the name of another module

No names, notes, pictures or other content of the world are sent.
