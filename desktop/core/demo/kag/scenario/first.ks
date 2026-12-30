*start|观星台
云把山顶的路切成了两段。[p]
门上有张便条，提醒你把灯留给迟归的人。[p]
[link target=*blue]点亮蓝灯[endlink][r]
[link target=*amber]点亮橙灯[endlink]
[s]

*blue
@eval exp="f.blue=true"
@jump target=*send

*amber
@eval exp="f.blue=false"
@jump target=*send

*send
@call storage="relay.ks" target="*signal"
灯塔的钟响了一次。[p]
@if exp="f.blue"
远方的小船在海湾里画了半个圆。[p]
[s]
@else
一队晚归的飞鸟穿过了云层。[p]
[s]
@endif
