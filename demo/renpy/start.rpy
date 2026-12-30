define voice = Character("守桥人")
init -2:
    $ low_water = True
init 1:
    if low_water and not persistent.closed:
        $ can_wade = True
    else:
        $ can_wade = False
default folded = False

label start:
    "夜里，河面漂来一张只有邮戳的旧信纸。"
    voice "桥那边有一盏灯。你想把信送回去吗？"
    menu:
        "折成纸船，顺水送去":
            $ folded = True
            jump bank
        "把信纸收好，走上石桥":
            jump bridge
