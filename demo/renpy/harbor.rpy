label bank:
    if can_wade:
        "��վ��ǳ̲�ϡ�ֽ��ײ������«έ�������ƹ��Ŷա�"
    else:
        "�Ҵ�ʯ�����������ֽ����"
    jump lantern

label bridge:
    "ʯ������һ�ź�С���վݣ����滭��һֻ����"
    menu:
        "���վ�Ҳ�۳ɴ�":
            $ folded = True
            jump bank
        "������ƹ���ȥ":
            jump lantern

label lantern:
    if folded:
        voice "�㿴�����������Ρ��������ŵİ��š�"
        return
    else:
        "���µ�Сľ���Ϸ���һ֧īˮ�ʡ�ԭ����������Ҫ������д��"
        return
