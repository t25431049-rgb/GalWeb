define keeper = Character("值班员")
default north = False
label start:
    keeper "早班交接，先看哪一座风标？"
    menu:
        "北堤":
            $ north = True
            jump record
        "南堤":
            $ north = False
            jump record