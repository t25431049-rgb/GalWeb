*start|����̨
�ư�ɽ����·�г������Ρ�[p]
�������ű�����������ѵ������ٹ���ˡ�[p]
[link target=*blue]��������[endlink][r]
[link target=*amber]�����ȵ�[endlink]
[s]

*blue
@eval exp="f.blue=true"
@jump target=*send

*amber
@eval exp="f.blue=false"
@jump target=*send

*send
@call storage="relay.ks" target="*signal"
������������һ�Ρ�[p]
@if exp="f.blue"
Զ����С���ں����ﻭ�˰��Բ��[p]
[s]
@else
һ������ķ��񴩹����Ʋ㡣[p]
[s]
@endif
