# Supported Blocks

Blocks the CLI compiles into runtime JavaScript.

## Events
| Opcode | Block |
| --- | --- |
| `event_whenflagclicked` | when green flag clicked |
| `event_whenkeypressed` | when key pressed |
| `event_whenthisspriteclicked` | when this sprite clicked |
| `event_whenbroadcastreceived` | when I receive |
| `event_broadcast` | broadcast |
| `event_broadcastandwait` | broadcast and wait |

## Motion
| Opcode | Block |
| --- | --- |
| `motion_movesteps` | move steps |
| `motion_turnleft` / `motion_turnright` | turn |
| `motion_gotoxy` | go to x, y |
| `motion_setx` / `motion_sety` | set x / set y |
| `motion_ifonedgebounce` | if on edge, bounce |

Position blocks accept connected reporters as inputs.

## Looks
| Opcode | Block |
| --- | --- |
| `looks_show` / `looks_hide` | show / hide |
| `looks_nextcostume` | next costume |
| `looks_switchcostumeto` | switch costume to |
| `looks_switchbackdropto` | switch backdrop to |
| `looks_setsizeto` | set size to |

## Sound
| Opcode | Block |
| --- | --- |
| `sound_play` | start sound |
| `sound_playuntildone` | play sound until done |
| `sound_setvolumeto` | set volume to |

## Control
| Opcode | Block |
| --- | --- |
| `control_wait` | wait |
| `control_forever` | forever |
| `control_if` / `control_if_else` | if / if else |
| `control_repeat_until` | repeat until |

## Sensing
| Opcode | Block |
| --- | --- |
| `sensing_askandwait` | ask and wait |
| `sensing_answer` | answer |
| `sensing_keypressed` | key pressed? |
| `sensing_mousex` / `sensing_mousey` | mouse x / y |
| `sensing_touchingobject` | touching object? |
| `sensing_touchingcolor` | touching color? |

## Operators
| Opcode | Block |
| --- | --- |
| `operator_and` | and |
| `operator_not` | not |
| `operator_equals` | = |

## Data
| Opcode | Block |
| --- | --- |
| `data_variable` | variable reporter |
| `data_setvariableto` | set variable |
| `data_changevariableby` | change variable by |
| `data_showvariable` / `data_hidevariable` | show / hide variable |
| `data_listcontents` | list reporter |
| `data_addtolist` | add to list |
| `data_insertatlist` | insert at index |
| `data_replaceitemoflist` | replace item |
| `data_deletealloflist` | delete all of list |
| `data_showlist` / `data_hidelist` | show / hide list |
