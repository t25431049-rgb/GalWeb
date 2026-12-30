label bank:
    if can_wade:
        "我站到浅滩上。纸船撞了两次芦苇，终于绕过桥墩。"
    else:
        "我从石阶上轻轻放下纸船。"
    jump lantern

label bridge:
    "石缝里有一张很小的收据，上面画着一只船。"
    menu:
        "把收据也折成船":
            $ folded = True
            jump bank
        "继续向灯光走去":
            jump lantern

label lantern:
    if folded:
        voice "你看，灯亮了两次。这是收信的暗号。"
        return
    else:
        "灯下的小木桌上放着一支墨水笔。原来，这封回信要由我来写。"
        return
