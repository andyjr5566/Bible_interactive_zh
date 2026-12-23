# 把錄音轉回文字，和台詞對一遍
import glob,os,sys
from faster_whisper import WhisperModel
m=WhisperModel('C:/Obsidian/video_maker/models/whisper' if os.path.exists('C:/Obsidian/video_maker/models/whisper/model.bin') else sorted(glob.glob('C:/Obsidian/video_maker/models/whisper/**/model.bin',recursive=True))[0].rsplit(os.sep,1)[0],device='cpu',compute_type='int8')
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','raw','voice','*.mp3'))):
    if len(sys.argv)>1 and os.path.basename(f)[:-4] not in sys.argv[1:]: continue
    s,_=m.transcribe(f,language='zh',beam_size=3); print(os.path.basename(f),''.join(x.text for x in s),flush=True)
