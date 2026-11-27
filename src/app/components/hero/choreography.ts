/**
 * Start of each entrance stage, in seconds from the first render frame. The
 * stages live in separate directives, so this table is the only place that
 * knows their order: a single timeline would hold references to the SplitText
 * targets, which `autoSplit` recreates on every reflow.
 *
 * The values are absolute starts, so a stage that grows longer can still reach
 * into the next one. If that becomes a real problem, the next step is a
 * conductor that sequences the stages.
 *
 * `actions` finishes last on purpose: its completion is the signal that starts
 * the wiggle (`(revealed)="wiggle.play()"`). A stage may start after it, as long
 * as it lands before the buttons do.
 */
export const ENTRANCE = {
	title: 0.1,
	copy: 0.5,
	actions: 1,
	burger: 1.2
} as const
