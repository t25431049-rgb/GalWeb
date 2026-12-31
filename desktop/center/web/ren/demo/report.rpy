label record:
    "指针稳住了。"
    menu:
        "记录读数":
            jump publish
        "交给晚班复核":
            keeper "记录本放在窗台上了。"
            return
label publish:
    if north:
        keeper "北堤，三级风。"
    else:
        keeper "南堤，二级风。"
    return