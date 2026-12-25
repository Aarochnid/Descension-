// ===== The score =====
// One theme for each circle, one for each guardian, one for the title and one for the stars at the end. A song is a row of chords (ch: one scale step per
// bar), short motifs that are sung on whatever chord sounds (mot: 0 is the root of the chord, 2 its third, 4 its fifth), an order for them (seq, one line
// for each verse), and parts. A part is [instruments, layer, kind, pattern, octave, loudness, place left or right, every so many bars].
// Layers: 0 always, 1 the melody, 2 the fight, 3 only when the guardian rages. Kinds: ~ whole chords, 5 root and fifth, a single notes of the chord,
// o steps of the scale that ignore the chord, m the melody, k the melody again some steps later, d a drum. In every pattern one sign is one step:
// a figure starts a note, - holds it, . is silence; a to g are the steps below the root.
const MODES = {
  aeo: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11], phd: [0, 1, 4, 5, 7, 8, 10],
  dbl: [0, 1, 4, 5, 7, 8, 11], hun: [0, 2, 3, 6, 7, 8, 11], mix: [0, 2, 4, 5, 7, 9, 10], ion: [0, 2, 4, 5, 7, 9, 11],
};
const CIRCLE_SONGS = [
  { nm: "Those who only sigh", k: 50, m: "dor", bpm: 62, st: 2, bar: 6, ch: "03042630", mot: ["4----3", "2-----", "4-5-4-", "2--1--", "2-1-0-"], seq: ["01032134", "21030124"], p: [
    ["oo", 0, "~", "x-----", 0, 0.42, 0], ["harp", 0, "a", "023432", 0, 0.42, -0.35], ["cello", 0, "a", "0-----", -1, 0.3, 0.2], [["flute", "viol", "flute", ""], 1, "m", "", 1, 0.5, 0.15],
    ["pizz", 2, "a", "0.2.3.", 0, 0.42, 0.3], ["dum", 2, "d", "x..o.o", 0, 0.5, 0], ["shake", 2, "d", "..x..x", 0, 0.12, -0.2]] },
  { nm: "Two on the wind", k: 54, m: "hmin", bpm: 64, st: 6, bar: 12, ch: "05340214", mot: ["4-----5-4-3-", "2-----4-----", "7-----6-5-4-", "4---3---2---", "2-----1-0---"], seq: ["01342134", "20341234"], p: [
    ["harp", 0, "a", "023456543432", 0, 0.28, -0.35], ["str", 0, "~", "x-----------", 0, 0.38, 0.15], ["cello", 0, "a", "0-----2-----", -1, 0.36, 0.2], [["viol", "reed", "viol", "ah"], 1, "m", "", 1, 0.5, -0.1],
    ["dum", 2, "d", "x.....x..x..", 0, 0.5, 0], ["tek", 2, "d", "...x..x...x.", 0, 0.2, 0.25], ["shake", 2, "d", "x.o.x.o.x.o.", 0, 0.12, -0.3]] },
  { nm: "The mire", k: 43, m: "phr", bpm: 56, st: 3, bar: 12, ch: "00105140", mot: ["0--0-12--...", "4--3-21--...", "2--2-34--2--", "2--1--0-----"], seq: ["01020123", "20210123"], p: [
    ["bass", 0, "a", "0.....2.....", 0, 0.62, 0], ["gurdy", 0, "5", "x-----------", 0, 0.2, -0.2], ["reed", 0, "~", "...x--...x--", 1, 0.15, 0.35], [["horn", "reed", "horn", "monk"], 1, "m", "", 1, 0.46, 0],
    ["drip", 0, "d", "....x......x", 0, 0.14, 0.4, 2], ["taiko", 2, "d", "x.....x..o..", 0, 0.55, 0], ["wood", 2, "d", "..o..o..o..o", 0, 0.24, -0.3]] },
  { nm: "Clockwork for two crowds", k: 52, m: "hmin", bpm: 96, st: 4, bar: 16, ch: "03405340", mot: ["0.2.4.3.2.1.0...", "7.6.5.4.3.2.4...", "4.4.5.4.3.3.2...", "4.3.2.1.0-------"], seq: ["01020123", "20212013"], p: [
    ["box", 0, "a", "0.3.2.4.3.2.4.3.", 1, 0.3, 0.3], ["cemb", 0, "a", "0.2.3.2.0.2.3.2.", 0, 0.2, -0.35], ["tick", 0, "d", "x.o.x.o.x.o.x.o.", 0, 0.12, 0], ["bass", 0, "a", "0-......2-......", -1, 0.46, 0], ["coins", 0, "d", "............x...", 0, 0.1, 0.4, 2],
    [["cemb", "flute", "cimb", ""], 1, "m", "", 1, 0.42, 0], ["box", 1, "k", "8", 0, 0.2, 0.4], ["dum", 2, "d", "X.....x.X..x....", 0, 0.5, 0], ["snare", 2, "d", "....x.......x...", 0, 0.26, 0.1], ["cello", 2, "a", "0.0.0.0.2.0.3.0.", -1, 0.34, 0.2]] },
  { nm: "The marsh of the angry", k: 45, m: "phr", bpm: 104, st: 4, bar: 14, ch: "00100310", mot: ["4---4-5-4-----", "2---1-0-------", "7---5-4-5-----", "4-3-1-0-------"], seq: ["01010213", "20210103"], p: [
    ["gurdy", 0, "5", "x-------------", 0, 0.22, -0.2], ["cello", 0, "o", "0-0.1-0.0-3.1-", 0, 0.36, 0.2], [["shawm", "brass", "horn", ""], 1, "m", "", 1, 0.34, 0],
    ["taiko", 2, "d", "X...x...x..x..", 0, 0.62, 0], ["snare", 2, "d", "....x.......x.", 0, 0.3, 0.1], ["brass", 2, "5", "x.....x.......", 0, 0.24, -0.1], ["tek", 2, "d", "..x...x...x..x", 0, 0.16, 0.3]] },
  { nm: "Office for the burning tombs", k: 47, m: "aeo", bpm: 60, st: 2, bar: 8, ch: "05602640", abs: 1, mot: ["2---1---", "2---0---", "1---g---", "0-------", "2-2-3-2-", "1-0-g---", "1-2-1---", "0-------"], seq: ["01234567", "01234567"], p: [
    ["organ", 0, "~", "x-------", 0, 0.28, 0], ["organ", 0, "a", "0-------", -1, 0.3, 0], [["monk", "monk", "ah", "horn"], 1, "m", "", 0, 0.52, 0], ["bell", 0, "a", "0.......", 1, 0.18, 0.3, 4],
    ["timp", 2, "a", "0.....0.", -1, 0.5, 0], ["cello", 2, "a", "0.0.0.0.", -1, 0.38, -0.2], ["str", 2, "~", "x---x---", 1, 0.2, 0.2]] },
  { nm: "Hoofs along the red river", k: 43, m: "phr", bpm: 100, st: 3, bar: 12, ch: "00560360", mot: ["0--4--7-----", "7--5--4-----", "4--4-54--2--", "4--1--0-----"], seq: ["01020123", "20210123"], p: [
    ["str", 0, "~", "x-----------", 1, 0.26, 0.15], ["cimb", 0, "a", "0..2..3..2..", 1, 0.28, -0.3], ["cello", 0, "a", "0-----------", 0, 0.36, 0.1], ["dum", 0, "d", "o.....o.....", 0, 0.3, 0], [["horn", "horn", "shawm", ""], 1, "m", "", 1, 0.48, 0],
    ["dum", 2, "d", "x.xx.xx.xx.x", 0, 0.42, 0], ["taiko", 2, "d", "X.....x.....", 0, 0.55, 0], ["wood", 2, "d", "..x..x..x..x", 0, 0.14, 0.3]] },
  { nm: "On tiptoe through the ditches", k: 48, m: "hun", bpm: 100, st: 4, bar: 14, ch: "00305140", mot: ["4.3.4.2.1.0...", "0.1.2.4...3...", "7.6.4.3.4.....", "2.1.2.1.0-----"], seq: ["01020123", "21012013"], p: [
    ["pizz", 0, "a", "0.2.3.0.2.3.4.", 0, 0.46, -0.2], ["marim", 0, "a", "..3...4...3...", 1, 0.26, 0.35], ["bass", 0, "a", "0-....0-..2-..", -1, 0.5, 0], ["glass", 0, "~", "x-------------", 1, 0.14, 0], [["reed", "flute", "marim", ""], 1, "m", "", 1, 0.4, 0.1],
    ["dum", 2, "d", "X...x...X..x..", 0, 0.5, 0], ["tek", 2, "d", "..x...x...x.x.", 0, 0.22, 0.25], ["shake", 2, "d", "x.x.x.x.x.x.x.", 0, 0.1, -0.3], ["cello", 2, "o", "0.0.1.0.0.3.4.", -1, 0.34, 0.2]] },
  { nm: "Under the ice", k: 49, m: "aeo", bpm: 46, st: 4, bar: 16, ch: "05035210", mot: ["4---------------", "....2-----------", "7-------6-------", "....4-------3---", "1-------0-------"], seq: ["01230134", "20130134"], p: [
    ["glass", 0, "~", "x---------------", 1, 0.32, 0], ["monk", 0, "a", "0---------------", 0, 0.26, -0.1], ["box", 0, "a", "....4.......3...", 1, 0.18, 0.4], [["glass", "viol", "ah", ""], 1, "m", "", 1, 0.36, -0.2],
    ["timp", 2, "a", "0..0............", 0, 0.5, 0], ["taiko", 2, "d", "x..x....x..o....", 0, 0.45, 0], ["cello", 2, "a", "0.0.0.0.0.0.0.0.", -1, 0.32, 0.2]] },
];
const GUARDIAN_SONGS = [
  { nm: "Homer", k: 50, m: "dor", bpm: 116, st: 2, bar: 8, ch: "06302640", mot: ["4-443-2-", "2-234-4-", "7-765-4-", "2-110---"], seq: ["01020123", "21012013"], p: [   // long, short, short: the measure of his own verse
    ["lyre", 0, "a", "0-234-32", 0, 0.5, -0.25], ["lyre", 0, "~", "x.......", 1, 0.3, 0.2], [["monk", "shawm", "monk", "flute"], 1, "m", "", 1, 0.44, 0], ["cello", 2, "a", "0-0-2-0-", -1, 0.42, 0.2],
    ["dum", 2, "d", "X..xX.x.", 0, 0.55, 0], ["tek", 2, "d", "..x...xx", 0, 0.22, 0.25], ["taiko", 3, "d", "X.X.X.XX", 0, 0.5, 0], ["ah", 3, "~", "x-------", 1, 0.3, 0]] },
  { nm: "Virgil", k: 48, m: "hmin", bpm: 112, st: 2, bar: 8, ch: "05340514", mot: ["0---2-4-", "7-----4-", "4-3-2---", "2---1-0-"], seq: ["01230123", "21030123"], p: [
    ["str", 0, "~", "x-------", 0, 0.36, 0.15], ["harp", 0, "a", "02343234", 0, 0.36, -0.3], [["horn", "viol", "horn", "viol"], 1, "m", "", 1, 0.48, 0], ["cello", 2, "a", "0.0.0.0.", -1, 0.44, 0.2], ["timp", 2, "a", "0...0.0.", -1, 0.5, 0],
    ["snare", 2, "d", "..o...oo", 0, 0.24, 0.1], ["brass", 3, "~", "x..x..x.", 0, 0.24, 0], ["taiko", 3, "d", "X...X.X.", 0, 0.5, 0]] },
  { nm: "Cleopatra", k: 45, m: "phd", bpm: 98, st: 4, bar: 16, ch: "00103160", mot: ["4---5.4.3.4.2---", "0---1.2.3.2.1---", "7-------5.4.3.4.", "1.2.1.0-........"], seq: ["01020123", "20120103"], p: [
    ["lute", 0, "a", "0...2...3...2...", 0, 0.4, -0.3], ["str", 0, "5", "x---------------", 0, 0.28, 0], [["reed", "viol", "reed", "ah"], 1, "m", "", 1, 0.5, 0.1], ["bass", 2, "a", "0-......0-..2...", -1, 0.5, 0], ["dum", 2, "d", "X.......X...x...", 0, 0.55, 0],
    ["tek", 2, "d", "..x...x.....x...", 0, 0.3, 0.25], ["shake", 2, "d", "x.o.x.o.x.o.x.o.", 0, 0.13, -0.3], ["taiko", 3, "d", "X..X..X.X..X..X.", 0, 0.45, 0], ["shawm", 3, "k", "8", 0, 0.24, 0.3]] },
  { nm: "Minos", k: 41, m: "hmin", bpm: 92, st: 2, bar: 8, ch: "04305340", mot: ["0---4---", "4-3-2---", "7---5-4-", "2-1-0---"], seq: ["01020123", "20210123"], p: [   // the bass coils down eight steps, like his tail
    ["organ", 0, "~", "x-------", 1, 0.28, 0], ["organ", 0, "o", "7-6-5-4-3-2-1-0-", 0, 0.36, 0], [["brass", "monk", "horn", "monk"], 1, "m", "", 1, 0.42, 0], ["timp", 2, "a", "0..00...", 0, 0.55, 0], ["bell", 2, "a", "0.......", 1, 0.3, 0.3, 4],
    ["snare", 2, "d", "....o.oo", 0, 0.26, 0.1], ["taiko", 3, "d", "X.xX.xX.", 0, 0.5, 0], ["str", 3, "a", "0.2.3.2.", 1, 0.3, -0.2]] },
  { nm: "Cerberus", k: 40, m: "phr", bpm: 138, st: 2, bar: 8, ch: "00100160", mot: ["0--1--0-", "3--2--1-", "4--4--5-", "1--1--0-"], seq: ["01020123", "20210123"], p: [   // three heads: the same growl three times, each a little later
    ["brass", 0, "o", "0..0..1.", 0, 0.34, 0], ["gurdy", 0, "5", "x-------", 0, 0.2, -0.2], [["horn", "horn", "monk", "horn"], 1, "m", "", 1, 0.4, -0.4], ["cello", 1, "k", "3", 0, 0.34, 0], ["shawm", 1, "k", "6", 0, 0.2, 0.4],
    ["taiko", 2, "d", "X..X..X.", 0, 0.6, 0], ["dum", 2, "d", ".xx.xx.x", 0, 0.34, 0], ["boom", 3, "d", "X..X..X.", 0, 0.5, 0], ["brass", 3, "5", "x..x..x.", 1, 0.2, 0.1]] },
  { nm: "Cerberus fed", k: 38, m: "phr", bpm: 118, st: 2, bar: 8, ch: "00160010", mot: ["0--1--3-", "4--3--1-", "0--0--1-", "3--1--0-"], seq: ["01020123", "21032103"], p: [
    ["brass", 0, "o", "0..0..0.0..0..1.", 0, 0.38, 0], ["gurdy", 0, "5", "x-------", 0, 0.22, -0.2], [["brass", "horn", "monk", "brass"], 1, "m", "", 1, 0.36, -0.4], ["cello", 1, "k", "3", 0, 0.36, 0], ["shawm", 1, "k", "6", 0, 0.2, 0.4],
    ["boom", 2, "d", "X..X..X.", 0, 0.6, 0], ["taiko", 2, "d", "X..x..xx", 0, 0.5, 0], ["chain", 2, "d", "....x...", 0, 0.2, 0.3, 2], ["dum", 3, "d", ".xx.xx.x", 0, 0.4, 0], ["organ", 3, "5", "x-------", 0, 0.26, 0]] },
  { nm: "Plutus", k: 48, m: "hmin", bpm: 172, st: 2, bar: 6, ch: "0044440033001400", mot: ["4.4.4.", "5.4.2.", "7-6.4.", "1.2.0-"], seq: ["0101210101212313", "2121010120210103"], p: [   // a waltz for someone who clucks
    ["bass", 0, "a", "0-....", -1, 0.56, 0], ["cemb", 0, "~", "..x.x.", 0, 0.28, -0.3], [["shawm", "cimb", "reed", "cimb"], 1, "m", "", 1, 0.4, 0.1], ["dum", 2, "d", "X.....", 0, 0.5, 0], ["tek", 2, "d", "..x.x.", 0, 0.24, 0.25],
    ["coins", 2, "d", "....x.", 0, 0.12, 0.4, 2], ["cello", 2, "a", "0-..2.", -1, 0.34, 0.2], ["taiko", 3, "d", "X..X.X", 0, 0.5, 0], ["brass", 3, "~", "x.....", 0, 0.24, 0]] },
  { nm: "Midas", k: 52, m: "dbl", bpm: 100, st: 2, bar: 8, ch: "01015140", mot: ["0---1-2-", "4---3-2-", "7-6-4---", "2-1-0---"], seq: ["01020123", "20210123"], p: [
    ["box", 0, "a", "0.2.4.2.", 1, 0.3, 0.3], ["ah", 0, "~", "x-------", 0, 0.34, 0], ["cimb", 0, "a", "0-2-3-2-", 0, 0.28, -0.3], ["gong", 0, "a", "0.......", -1, 0.3, 0, 4], [["cimb", "ah", "brass", "ah"], 1, "m", "", 1, 0.42, 0],
    ["anvil", 2, "d", "x...x.x.", 0, 0.16, 0.3], ["taiko", 2, "d", "X..xX...", 0, 0.55, 0], ["cello", 2, "a", "0.0.0.0.", -1, 0.4, 0.2], ["brass", 3, "~", "x..x..x.", 0, 0.24, 0], ["crash", 3, "d", "X.......", 0, 0.22, 0, 4]] },
  { nm: "Fury without a name", k: 43, m: "phr", bpm: 132, st: 4, bar: 16, ch: "00100310", mot: ["4-4-4-5-4---2---", "2-2-2-3-2---0---", "7---5---4-5-4---", "1---1-2-0-------"], seq: ["01020123", "20210123"], p: [
    ["cello", 0, "o", "0.0.0.1.0.0.3.1.", 0, 0.46, 0.1], ["gurdy", 0, "5", "x---------------", 0, 0.18, -0.2], [["shawm", "brass", "viol", "brass"], 1, "m", "", 1, 0.34, 0], ["brass", 2, "5", "x.....x.....x...", 0, 0.26, 0], ["taiko", 2, "d", "X.....x.X..x....", 0, 0.62, 0],
    ["snare", 2, "d", "....X.......X..o", 0, 0.36, 0.1], ["shake", 2, "d", "x.o.x.o.x.o.x.o.", 0, 0.12, -0.3], ["dum", 3, "d", "..x...x...x...xx", 0, 0.44, 0], ["anvil", 3, "d", "X.......X.......", 0, 0.16, 0.3]] },
  { nm: "Filippo Argenti", k: 44, m: "phr", bpm: 142, st: 4, bar: 16, ch: "00103140", mot: ["4---4-4-5-4-2---", "7---5-4-2-4-----", "0-0-1-2-4---2---", "2-1-1---0-------"], seq: ["01020123", "21012013"], p: [
    ["cello", 0, "o", "0.00.01.0.00.31.", 0, 0.46, 0.1], ["organ", 0, "5", "x---------------", 0, 0.2, 0], [["brass", "shawm", "horn", "brass"], 1, "m", "", 1, 0.36, 0], ["brass", 2, "5", "x..x......x.....", 0, 0.26, -0.1], ["taiko", 2, "d", "X..x..x.X..x..x.", 0, 0.6, 0],
    ["snare", 2, "d", "....X.......X.xx", 0, 0.36, 0.1], ["bell", 2, "a", "0...............", 1, 0.24, 0.3, 4], ["boom", 3, "d", "X...X...X...X...", 0, 0.46, 0], ["crash", 3, "d", "X...............", 0, 0.24, 0, 4]] },
  { nm: "Megaera", k: 50, m: "hmin", bpm: 76, st: 6, bar: 12, ch: "05140534", mot: ["7-------6-7-", "4-----5-4-2-", "7-----8---7-", "2-----1-0---"], seq: ["01230123", "21230123"], p: [
    ["str", 0, "~", "x-----------", 0, 0.32, 0], ["viol", 0, "a", "2.3.2.3.2.3.", 1, 0.18, 0.35], [["shawm", "viol", "shawm", "ah"], 1, "m", "", 1, 0.36, -0.1], ["cello", 2, "a", "0..0..0..0.0", -1, 0.44, 0.2], ["taiko", 2, "d", "X.....x..x..", 0, 0.6, 0],
    ["tek", 2, "d", "..x..x..x..x", 0, 0.22, -0.25], ["snare", 2, "d", "......x.....", 0, 0.3, 0.1], ["organ", 3, "~", "x-----------", 0, 0.24, 0], ["boom", 3, "d", "X..X..X..X..", 0, 0.46, 0]] },
  { nm: "Alecto and Tisiphone", k: 51, m: "hmin", bpm: 84, st: 6, bar: 12, ch: "01400534", mot: ["7---6---7---", "4---5---4-2-", "7-8-7---4---", "2---1---0---"], seq: ["01230123", "20130123"], p: [   // two voices that chase each other
    ["organ", 0, "5", "x-----------", 0, 0.22, 0], ["str", 0, "a", "2.3.4.3.2.3.", 0, 0.28, 0.2], [["viol", "shawm", "viol", "shawm"], 1, "m", "", 1, 0.36, -0.45], ["shawm", 1, "k", "6", 0, 0.24, 0.45], ["cello", 2, "a", "0..0..0..0.0", -1, 0.44, 0],
    ["taiko", 2, "d", "X..x..X..x.x", 0, 0.58, 0], ["snare", 2, "d", "......X.....", 0, 0.32, 0.1], ["ah", 3, "~", "x-----------", 1, 0.3, 0], ["boom", 3, "d", "X..X..X..X..", 0, 0.46, 0], ["crash", 3, "d", "X...........", 0, 0.22, 0, 4]] },
  { nm: "The Minotaur", k: 40, m: "phr", bpm: 126, st: 2, bar: 8, ch: "00010410", mot: ["0-------", "1---0---", "4-----3-", "1--1--0-"], seq: ["01020123", "20210123"], p: [   // the marimba runs through the maze and never finds the way out
    ["marim", 0, "a", "02303203", 1, 0.32, 0.35], ["brass", 0, "o", "0..0..1.", 0, 0.36, 0], [["horn", "brass", "horn", "monk"], 1, "m", "", 1, 0.46, -0.1], ["boom", 2, "d", "X..X..X.", 0, 0.6, 0], ["taiko", 2, "d", "X..x..xx", 0, 0.55, 0],
    ["wood", 2, "d", "x.xx.xx.", 0, 0.2, 0.3], ["cello", 2, "a", "0..0..0.", 0, 0.4, 0.2], ["anvil", 3, "d", "X.....x.", 0, 0.16, -0.3], ["shawm", 3, "k", "3", 0, 0.24, 0.3]] },
  { nm: "Nessus", k: 45, m: "aeo", bpm: 132, st: 3, bar: 12, ch: "05602640", mot: ["0--4--7--4--", "5--4--2-----", "7--7-57--4--", "4--1--0-----"], seq: ["01020123", "20210123"], p: [
    ["cimb", 0, "a", "0.22.33.22.3", 0, 0.28, -0.3], ["str", 0, "~", "x-----------", 0, 0.32, 0.15], [["horn", "viol", "horn", "shawm"], 1, "m", "", 1, 0.48, 0], ["dum", 2, "d", "X.xx.xX.xx.x", 0, 0.46, 0], ["taiko", 2, "d", "X.....X.....", 0, 0.55, 0],
    ["cello", 2, "a", "0..0..2..0..", -1, 0.42, 0.2], ["snare", 2, "d", "...x.....x.x", 0, 0.26, 0.1], ["brass", 3, "~", "x.....x.....", 0, 0.26, 0], ["crash", 3, "d", "X...........", 0, 0.22, 0, 4]] },
  { nm: "Geryon", k: 47, m: "hun", bpm: 118, st: 4, bar: 14, ch: "00305140", mot: ["7.6.7.4.5.3.4.", "4-----3.2.3...", "2.3.4.6.7-----", "2.1.2.1.0-----"], seq: ["01020123", "21012013"], p: [   // seven to the bar: it circles and is never where it was
    ["harp", 0, "a", "0.1.2.3.4.3.2.", 0, 0.32, -0.3], ["str", 0, "~", "x-------------", 0, 0.28, 0.1], [["reed", "viol", "flute", "reed"], 1, "m", "", 1, 0.44, 0.1], ["pizz", 2, "a", "0.0.3.0.0.2.3.", -1, 0.5, 0], ["dum", 2, "d", "X...x...X..x..", 0, 0.55, 0],
    ["tek", 2, "d", "..x...x...x.x.", 0, 0.24, 0.25], ["shake", 2, "d", "x.x.x.x.x.x.x.", 0, 0.12, -0.3], ["taiko", 3, "d", "X...X...X..X..", 0, 0.5, 0], ["brass", 3, "5", "x.......x.....", 0, 0.26, 0]] },
  { nm: "Malacoda", k: 46, m: "mix", bpm: 118, st: 4, bar: 16, ch: "04040340", mot: ["0..00.0.2...4...", "4..44.4.2...0...", "7...4.5.4...2...", "4.2.1.2.0-......"], seq: ["01020123", "20210123"], p: [   // a march for ten devils and one rude trumpet
    ["horn", 0, "a", "0...2...0...2...", -1, 0.5, 0], ["reed", 0, "~", "....x.......x...", 1, 0.18, 0.3], [["brass", "shawm", "brass", "brass"], 1, "m", "", 1, 0.38, 0], ["boom", 2, "d", "X.......X.......", 0, 0.6, 0], ["snare", 2, "d", "x..xx.x.x..xx.xx", 0, 0.28, 0.15],
    ["tek", 2, "d", "....x.......x...", 0, 0.24, -0.2], ["cello", 2, "a", "0...0...0...0...", -1, 0.36, 0.2], ["taiko", 3, "d", "X..X..X.X..X..X.", 0, 0.5, 0], ["shawm", 3, "k", "8", 0, 0.24, 0.35], ["crash", 3, "d", "X...............", 0, 0.24, 0, 2]] },
  { nm: "Antaeus", k: 48, m: "aeo", bpm: 78, st: 2, bar: 8, ch: "00560340", mot: ["0-----4-", "4---2---", "7-----5-", "2---0---"], seq: ["01020123", "20210123"], p: [
    ["glass", 0, "~", "x-------", 1, 0.2, 0.2], ["gong", 0, "a", "0.......", -1, 0.34, 0, 4], ["cello", 0, "a", "0-0-0-0-", -1, 0.44, 0], [["horn", "brass", "horn", "monk"], 1, "m", "", 0, 0.5, 0], ["boom", 2, "d", "X...X...", 0, 0.7, 0], ["timp", 2, "a", "0..00...", -1, 0.5, 0],
    ["taiko", 2, "d", "X...X.xx", 0, 0.5, 0], ["anvil", 2, "d", "......x.", 0, 0.14, 0.35], ["brass", 3, "~", "x---x---", 0, 0.26, 0], ["snare", 3, "d", "..xx..xx", 0, 0.28, 0.1], ["crash", 3, "d", "X.......", 0, 0.24, 0, 4]] },
  { nm: "Lucifer", k: 50, m: "hmin", bpm: 98, st: 2, bar: 8, ch: "05140340", mot: ["7---5-4-", "4-3-2---", "7-8-7-4-", "2-1-0---"], seq: ["01230123", "21230123"], p: [
    ["organ", 0, "~", "x-------", 0, 0.26, 0], ["organ", 0, "a", "0-------", -1, 0.32, 0], ["bell", 0, "a", "0.......", 1, 0.2, 0.3, 2], [["ah", "monk", "ah", "brass"], 1, "m", "", 1, 0.46, 0], ["str", 2, "a", "0.2.3.2.", 0, 0.32, -0.2], ["timp", 2, "a", "0.000.0.", -1, 0.55, 0],
    ["taiko", 2, "d", "X...X.xx", 0, 0.55, 0], ["monk", 2, "5", "x-------", 0, 0.3, 0], ["brass", 3, "~", "x..x..x.", 0, 0.26, 0], ["boom", 3, "d", "X.X.X.X.", 0, 0.46, 0], ["crash", 3, "d", "X.......", 0, 0.26, 0, 4], ["viol", 3, "k", "4", 1, 0.2, 0.4]] },
];
const TITLE_SONG = { nm: "The dark wood", k: 50, m: "aeo", bpm: 58, st: 2, bar: 8, ch: "05340560", mot: ["4---3-2-", "2-------", "4---5-7-", "7---4---", "2-1-0---"], seq: ["01012304", "23230104"], p: [
  ["oo", 0, "~", "x-------", 0, 0.42, 0], ["harp", 0, "a", "02343234", 0, 0.4, -0.3], ["cello", 0, "a", "0-------", -1, 0.36, 0.2], [["cello", "flute", "viol", "ah"], 1, "m", "", 1, 0.5, 0.1], ["bell", 0, "a", "0.......", 1, 0.16, 0.35, 4]] };
const STARS_SONG = { nm: "To see again the stars", k: 50, m: "ion", bpm: 62, st: 2, bar: 8, ch: "04530340", mot: TITLE_SONG.mot, seq: ["01012304", "23230104"], p: [   // the first theme once more, in the light
  ["ah", 0, "~", "x-------", 0, 0.36, 0], ["harp", 0, "a", "02345432", 0, 0.42, -0.3], ["glass", 0, "a", "4---5---", 1, 0.18, 0.4], ["str", 0, "~", "x-------", 0, 0.26, 0.2], ["cello", 0, "a", "0-------", -1, 0.36, 0], [["flute", "viol", "ah", "viol"], 1, "m", "", 1, 0.5, 0.1], ["bell", 0, "a", "0.......", 1, 0.14, 0.3, 4]] };

// lv: how loud each one is played, so that all of them are equally loud to the ear (measured). hf: how far the drums step forward when a circle wakes up.
[[0.72, 2.3], [0.68, 2.2], [1.13, 2], [1.11, 1.6], [1.04, 1.7], [0.94, 1.7], [1, 1.6], [0.92, 1.6], [1.33, 1.7]].forEach(([lv, hf], i) => Object.assign(CIRCLE_SONGS[i], { lv, hf }));
[1.16, 1.08, 1.06, 1.15, 1.07, 1.05, 1.36, 1.43, 1.2, 1.08, 1.26, 1.06, 1.02, 1.06, 0.95, 1.55, 1.11, 1.1].forEach((lv, i) => { GUARDIAN_SONGS[i].lv = lv; });
TITLE_SONG.lv = 0.91; STARS_SONG.lv = 0.82;

// ---------- from the page to notes ----------
const CHORD = [0, 2, 4, 7, 9, 11, 14, 16];   // the notes of a chord, counted in steps of the scale
const stepOf = c => c >= "0" && c <= "9" ? +c : c >= "a" && c <= "g" ? c.charCodeAt(0) - 104 : null;   // a..g = -7..-1
const midiOf = (s, d) => { const m = MODES[s.m], n = m.length, o = Math.floor(d / n); return s.k + 12 * o + m[d - o * n]; };
function readPattern(pat, fn) { for (let i = 0; i < pat.length; i++) { const c = pat[i]; if (c === "-" || c === ".") continue; let n = 1; while (pat[i + n] === "-") n++; fn(c, i, n); } }   // fn(sign, at step, how many steps)
// The melody of one verse: [step, how long, scale step] for all of its bars. Each motif starts in the octave nearest to where the last one stopped.
const VERSES = new Map();
function verse(s, v) {
  const id = s.nm + v; let L = VERSES.get(id); if (L) return L; L = [];
  const seq = s.seq[v % s.seq.length]; let last = 6;
  for (let b = 0; b < s.ch.length; b++) {
    const m = s.mot[seq[b]]; if (!m) continue; const r = s.abs ? 0 : +s.ch[b]; let sh = 0;
    if (!s.abs) { let f = null; readPattern(m, c => { if (f === null) f = stepOf(c); }); let best = 99; for (const o of [-7, 0, 7]) { const d = r + f + o, q = Math.abs(d - last) + (d < -1 ? (-1 - d) * 3 : 0) + (d > 11 ? (d - 11) * 3 : 0); if (q < best) { best = q; sh = o; } } }
    readPattern(m, (c, i, n) => { const d = r + sh + stepOf(c); L.push([b * s.bar + i, n, d]); last = d; });
  }
  VERSES.set(id, L); return L;
}
// Everything that sounds in one bar: [instrument, note, step in the bar, how many steps, loudness, part]
const LOUD = { X: 1, x: 0.74, o: 0.46 };
function barNotes(s, bar) {
  const B = s.ch.length, b = bar % B, v = Math.floor(bar / B), r = +s.ch[b], out = [];
  s.p.forEach(([ins, , kind, pat, oct, vol, , every], pi) => {
    if (every && bar % every) return;
    if (kind === "m" || kind === "k") {
      const main = s.p.find(q => q[2] === "m")[0], who = kind === "m" ? ins[v % ins.length] : main[v % main.length] ? ins : ""; if (!who) return;
      const late = kind === "k" ? +pat : 0, a = b * s.bar - late, low = who === "monk" || who === "horn" || who === "cello" || who === "brass" ? -1 : 0;   // the deep ones sing an octave lower
      const pick = (L, off) => { for (const [at, n, d] of L) if (at + off >= a && at + off < a + s.bar) out.push([who, midiOf(s, d) + 12 * (oct + (kind === "m" && !s.abs ? low : 0)), at + off - a, n, vol, pi]); };
      pick(verse(s, v), 0); if (late && !b && v) pick(verse(s, v - 1), -B * s.bar); return;
    }
    const L = pat.length, from = (bar * s.bar) % L;
    readPattern(pat, (c, i, n) => {
      const at = i - from; if (at < 0 || at >= s.bar) return;
      if (kind === "d") out.push([ins, 60, at, n, vol * LOUD[c], pi]);
      else if (kind === "~") for (const d of [0, 2, 4]) out.push([ins, midiOf(s, r + d) + 12 * oct, at, n, vol * 0.62, pi]);
      else if (kind === "5") for (const d of [0, 4]) out.push([ins, midiOf(s, r + d) + 12 * oct, at, n, vol * 0.76, pi]);
      else out.push([ins, midiOf(s, kind === "o" ? stepOf(c) : r + CHORD[stepOf(c)]) + 12 * oct, at, n, vol, pi]);
    });
  });
  return out;
}
const stepTime = (s, rage) => 60 / (s.bpm * s.st) / (rage ? 1.13 : 1);
// Which recordings a song needs, the first bars first.
function songNeeds(s) { const L = new Set(); for (let b = 0; b < s.ch.length * 4; b++) for (const [i, m] of barNotes(s, b)) L.add(`i|${i}|${SYN.insRoot(i, m)}`); return [...L]; }
