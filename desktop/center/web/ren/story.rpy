# SPDX-License-Identifier: GPL-3.0-only
define config.screen_width = 960
define config.screen_height = 540
define config.has_music = False
define config.has_sound = False
define config.has_voice = False
define config.autosave_on_choice = False
define config.autosave_on_quit = False
define config.autosave_frequency = None
define config.developer = False
define config.save_directory = "gw_@ID@"
define config.version = "1"
define base = "#132539"
define ink = "#254565"
define trim = "#95e1c4"

init python:
    import emscripten
    def report_save():
        emscripten.run_script_string("window.flushSlot()")

style line_button is button:
    background Solid(ink)
    hover_background Solid(trim)
    insensitive_background Solid("#28343e")
    xysize (350, 64)
    padding (18, 6)
style line_button_text is text:
    size 20
    color "#ffffff"
    hover_color "#142337"
    insensitive_color "#83909a"
    align (0.5,0.5)

screen cover(section, heading, note, a, act, b, other):
    add Solid(base)
    add Solid(ink) xpos 0 ypos 0 xysize (960,8)
    add Solid(trim) xpos 58 ypos 58 xysize (38,4)
    text section xpos 112 ypos 47 size 20 color trim
    text heading xpos 56 ypos 128 size 38 color "#ffffff"
    text note xpos 60 ypos 231 xmaximum 840 size 22 color "#e1e6ea"
    textbutton a style "line_button" xpos 60 ypos 362 action act
    textbutton b style "line_button" xpos 448 ypos 362 action other
    text config.name xpos 60 ypos 483 size 17 color trim
    if not main_menu:
        textbutton "Save 01" xpos 754 ypos 40 text_size 20 text_color "#95e1c4" action [FileSave(1,page="1",confirm=False), Function(report_save)]
    text "GALWEB    /    REN'PY" xpos 703 ypos 483 size 17 color trim

