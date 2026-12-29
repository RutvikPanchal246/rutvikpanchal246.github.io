"""Small pixel-art scenes. Separate sprite layers allow motion without moving the scenery."""
from random import Random

sprites = {
    "sky": [
        "          kk       ",
        "        kkwwk      ",
        "      kkwwwbk      ",
        "    kkwwwwbbk      ",
        "  kkwwwwwbbk    kk ",
        "kkwwwwwwbbk   kkWk ",
        "krrrrrrrkk  kkWWk  ",
        " krrroooorkkWbbk   ",
        "  kkrrroooorkkk    ",
        "    kkrrroooook    ",
        "      kkrrrkkk     ",
        "        kkk        "],
    "keep": [
        "       kk        ",
        "      kyyk       ",
        "     kywyk       ",
        "    kywwwyk      ",
        "   kyywwwyyk     ",
        "  kyywwwwyyyk    ",
        " kywyyywyyoyyk   ",
        "kywwwyyyyoooyyk  ",
        " kywyoooorrrok   ",
        "  kyoorrmmrok    ",
        "   koorrmmrk     ",
        "    kormmrk      ",
        "     krmrk       ",
        "      krk        ",
        "       k         "],
    "forest": [
        "    kk        kk     ",
        "    krkk    kkrk     ",
        "    kroppkkpprrk     ",
        "    kropooooopok     ",
        "   kroooooooooork    ",
        "   krrooooooookrk    ",
        "  krrwookoowwokwkk   ",
        "   kwwwowwwwwwwkk    ",
        "kk  krwwwwwwwwwk     ",
        "kwkkkrrrwwwwwkk      ",
        "kwwworrrgggggk       ",
        " kwworroggrrwk       ",
        "  krrorrrrorwk       ",
        "   kkkrrkkrrk        ",
        "     kkk  kkk        "],
    "drift": [
        "        kkkkkkkkkk       ",
        "      kkrrrrrrrrrrkk     ",
        "     krkbbbbwwbbbbkrk    ",
        "    krkbbbbbwwbbbbbkork  ",
        "  kkkkkkkkkkkkkkkkkkkkk  ",
        " krrrrrrrrrrrrrrrrrrrrrk ",
        " krwwwwrrrkkkkkrrrwwwwrk ",
        " kroooorrrkyyykrrroooork ",
        " krrrrrrrrrrrrrrrrrrrrrk ",
        " kkkkkkkkkkkkkkkkkkkkkkk ",
        "  kkkk             kkkk  "],
    "space": [
        "        k        ",
        "       kwk       ",
        "       kwk       ",
        "      kwwwk      ",
        "      kwbwk      ",
        "  k  kWbbbWk  k  ",
        " krk kWbbbWk krk ",
        " kwkkWWbbbWWkkwk ",
        " kwwWWWWbWWWWwwk ",
        "kwWrrWwwwwwWrrWwk",
        "krkkkWrryrrWkkkrk",
        "kk   kkkkkkk   kk",
        "      o y o      ",
        "      y w y      ",
        "        y        "]
}
palette = dict(k='#202044', w='#fffcea', W='#99cbff', b='#447af1', r='#eb454a',
               o='#ff9136', y='#ffdf54', p='#ffc397', g='#17a578', m='#ad285d')


def box(x,y,w,h,c):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>'


def sprite(key):
    # Combine pixels of the same color into a single SVG path.
    paths = {}
    for y,row in enumerate(sprites[key]):
        for x,color in enumerate(row):
            if color != ' ':
                paths[color] = paths.get(color,'') + f'M{x} {y}h1v1h-1z'
    return ''.join(f'<path fill="{palette[c]}" d="{d}"/>' for c,d in paths.items())


def scene(key):
    rng = Random(key)
    parts = []
    def block(*args):
        parts.append(box(*args))
    def star(x,y,c):
        block(x-1,y,3,1,c)
        block(x,y-1,1,3,c)
    def cloud(x,y,c):
        for a,b,w,h in [(0,0,30,2),(4,-2,23,3),(8,-5,14,4),(11,-7,7,3)]:
            block(x+a,y+b,w,h,c)
    def hill(x,y,c,snow):
        for i in range(16):
            block(x-2*i,y+i*2,4*i+4,2,snow if i<3 else c)
            block(x+1,y+i*2,2*i+3,2,'#ffffff35')
    def pine(x,y,c):
        for i in range(3):
            for j in range(4):
                block(x-i-j,y+i*5+2*j,2*(i+j)+1,2,c)
        block(x-1,y+18,3,5,c)
    if key in ('sky','forest','drift'):
        for x,y in [(-9,19),(48,12),(28,30)]:
            cloud(x,y,'#fffef2b0')
    if key=='sky':
        for x,y in [(3,36),(48,29),(26,42),(68,41)]:
            hill(x,y,'#589eea','#fafdff')
        for x,y in [(-12,49),(45,46),(12,51),(-5,56),(32,58),(54,54)]:
            cloud(x,y,'#feffff')
        for x in (7,15,23):
            y=34-x//2
            block(x,y,4,6,'#da8528')
            block(x-1,y+1,6,4,'#ffb825')
            block(x,y,4,5,'#ffe746')
            block(x+1,y+1,1,3,'white')
    elif key=='forest':
        for x,y in [(0,25),(43,29),(66,22)]:
            hill(x,y,'#64c6b0','#edfff8')
        for x in range(0,75,6):
            pine(x,rng.randrange(26,36),'#2c9e82')
        for x,y in [(0,16),(10,28),(54,26),(62,12),(67,21)]:
            pine(x,y,'#126958')
            pine(x-2,y+11,'#125349')
        block(0,46,70,16,'#83513a')
        block(0,46,70,5,'#7ec84b')
        block(0,46,70,2,'#c2ee64')
        for i in range(70):
            block(rng.randrange(65),rng.randrange(51,60),3,2,rng.choice(['#693d38','#a36341']))
        for x in (3,9,15,50,56,61):
            block(x,44,1,2,'#73ab43')
            star(x,43,rng.choice(['#ffe273','#fffde1']))
    elif key=='keep':
        block(0,49,68,12,'#382568')
        for x,y in [(3,22),(18,32),(48,30),(58,17)]:
            block(x,y,10,52-y,'#7252ab')
            block(x,y,3,52-y,'#553590')
            for i in range(7):
                block(x+4-i,y-12+i*2,2+2*i,2,'#573691')
            block(x+4,y+4,2,5,'#ffdf84')
        for x in (-2,9,47,58):
            block(x,37,9,5,'#382568')
            block(x,42,11,13,'#382568')
        for i in range(6):
            for j in range(8):
                block(j*10-5*(i%2),46+i*3,9,2,'#513681')
    elif key=='drift':
        for i in range(-12,13):
            w=int((144-i*i)**.5)
            if i<4 or i%3: block(34-w,24+i,w*2,1,'#fff495')
        for x in range(0,68,4):
            y=rng.randrange(24,36)
            block(x,y,4,40-y,'#88508c')
            for j in range(y+1,37,3): block(x+1,j,1,1,'#ffbe71')
        block(0,37,68,25,'#39315d')
        for i in range(23):
            for x in [22-i,44+i]:
                block(x,37+i,3,1,'#fff6ca' if i%6<3 else '#f75067')
        for y in (39,44,51,57): block(34,y,2,3,'#ffcb6c')
        for x,y in [(2,22),(58,18)]:
            block(x,y,2,22,'#452755')
            for j in range(5):
                block(x-8+2*j,y-j,18-j*4,2,'#452755')
                block(x-7+j,y+j,2,2,'#452755')
                block(x+7-j,y+j,2,2,'#452755')
    else:
        for i in range(70):
            block(rng.randrange(67),rng.randrange(58),1,1,'#ffffffaa')
        for i in range(-9,10):
            w=int((81-i*i)**.5)
            block(51-w,16+i,2*w,1,'#f69eea' if i<1 else '#a677ed')
        for i in range(15): block(36+i*2,20-i//2,4,2,'#ffdf97')
        for x,y in [(5,29),(15,8),(51,41),(59,34),(12,48)]:
            block(x,y,1,7,'#bdb0ff')
            block(x,y,1,4,'#fdffff')
    for x,y in [(8,10),(25,15),(56,27),(44,8),(16,39)]:
        star(x,y,'#fffde8')
    return ''.join(parts)


def cover(key):
    x,y = {'forest':(13,17),'sky':(23,7),'keep':(18,13),'drift':(8,28),'space':(16,16)}[key]
    return f'''<svg class="cover" viewBox="0 0 68 60" shape-rendering="crispEdges" aria-hidden="true">
{scene(key)}<g class="player"><g transform="translate({x} {y}) scale(2)">{sprite(key)}</g></g></svg>'''
