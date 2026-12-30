# HoopSide

Basketball scores, and an agent that answers questions about them with interfaces.

## Language

### People and agents

**Fan**:
The person using the site. There are no accounts.
_Avoid_: User, visitor

**Agent**:
What answers questions. It picks a tool; code draws the answer.
_Avoid_: Bot, assistant, AI

**Demo model**:
The scripted stand-in for Gemini that answers when there is no API key. The agent is the same either way.
_Avoid_: Mock, fake agent

### League

**League**:
Teams, games, players and the MVP race as they stood at one moment. Every screen and every answer reads one league. It holds finished games only.
_Avoid_: Database, feed

**Live league**:
The league as read from ESPN on the current league day. "Live" is about where it comes from: it has no games in progress.
_Avoid_: Real-time, feed

**Saved copy**:
The league kept in the repo, from NBA.com. Tests use it, and fans see it, with its date, when no live league has ever loaded.
_Avoid_: Snapshot, mock data

**Day**:
A date with games. The live league holds every one of the season so far, the saved copy three; the latest day is the last of them.
_Avoid_: Slate, matchday

**League day**:
The 24 hours from 5am in New York, when the last game of the night is over. The live league is loaded once per league day.
_Avoid_: Today, calendar day

**Last update**:
When the live league was loaded, on the fan's own clock.
_Avoid_: Refreshed, synced

**Game leader**:
The one player per team whose line is loaded for a game, on the latest day only.
_Avoid_: Star, top scorer

**Line**:
A game leader's points, rebounds and assists in one game.
_Avoid_: Stats, box score

**Averages**:
A player's or a team's season per game. Loaded for every team, and for top scorers and the MVP race among players.
_Avoid_: Stats (that covers lines too)

**Team polygon**:
Two teams' averages drawn as overlapping shapes, scaled to the league's range.
_Avoid_: Radar, pentagon, spider chart

**MVP race**:
The three players with the shortest DraftKings odds to win the award, as ESPN lists them. The odds are never shown.
_Avoid_: Ranking, ladder

**Top game**:
One of a day's best games: the closest ones first, then the biggest line.
_Avoid_: Highlight

**Badge**:
A team's logo on a white disc.
_Avoid_: Avatar, icon

### Conversation

**Question**:
What a fan asks, typed or pressed.
_Avoid_: Prompt, message

**Turn**:
One question and everything the agent answered with.
_Avoid_: Message (that's one entry in it)

**Surface**:
A piece of interface the agent shows in an answer, described in A2UI.
_Avoid_: Widget, card (that's one component)

**Headline**:
The first line of a surface, written by code from the numbers under it.
_Avoid_: Title, summary (that's what the model reads)

**Surface action**:
What a button on a surface does: asks a question, or opens a game.
_Avoid_: Event, callback
