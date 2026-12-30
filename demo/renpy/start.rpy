define voice = Character("������")
init -2:
    $ low_water = True
init 1:
    if low_water and not persistent.closed:
        $ can_wade = True
    else:
        $ can_wade = False
default folded = False

label start:
    "ҹ�����Ư��һ��ֻ���ʴ��ľ���ֽ��"
    voice "���Ǳ���һյ�ơ���������ͻ�ȥ��"
    menu:
        "�۳�ֽ����˳ˮ��ȥ":
            $ folded = True
            jump bank
        "����ֽ�պã�����ʯ��":
            jump bridge
