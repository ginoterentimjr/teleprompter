// Reconhecimento de voz da Apple dentro do próprio aplicativo. Recebe o som do microfone já escolhido na tela e devolve o texto.
#import <Foundation/Foundation.h>
#import <AVFoundation/AVFoundation.h>
#import <Speech/Speech.h>
#include <node_api.h>
#include <string>
static napi_threadsafe_function saida=nullptr;
struct Ev{std::string tipo,texto;double id;};
static void chama(napi_env e,napi_value f,void*,void*d){Ev*v=(Ev*)d;if(e&&f){napi_value a[3],g;napi_create_string_utf8(e,v->tipo.c_str(),v->tipo.size(),&a[0]);napi_create_double(e,v->id,&a[1]);napi_create_string_utf8(e,v->texto.c_str(),v->texto.size(),&a[2]);napi_get_global(e,&g);napi_call_function(e,g,f,3,a,nullptr);}delete v;}
static void diz(const char*t,double id,NSString*x){if(saida)napi_call_threadsafe_function(saida,new Ev{t,x?x.UTF8String:"",id},napi_tsfn_nonblocking);}
static SFSpeechRecognizer*R=nil;static SFSpeechAudioBufferRecognitionRequest*Q=nil;static SFSpeechRecognitionTask*T=nil;static AVAudioFormat*F=nil;static double atual=0;
static SFSpeechRecognizer*rec(){if(!R){R=[[SFSpeechRecognizer alloc]initWithLocale:[NSLocale localeWithLocaleIdentifier:@"pt-BR"]];R.queue=[NSOperationQueue new];R.queue.maxConcurrentOperationCount=1;}return R;}
static napi_value nada(napi_env e){napi_value u;napi_get_undefined(e,&u);return u;}
static napi_value Liga(napi_env e,napi_callback_info i){size_t n=1;napi_value a[1],nm;napi_get_cb_info(e,i,&n,a,nullptr,nullptr);napi_create_string_utf8(e,"voz",3,&nm);napi_create_threadsafe_function(e,a[0],nullptr,nm,0,1,nullptr,nullptr,nullptr,chama,&saida);napi_unref_threadsafe_function(e,saida);return nada(e);}
static NSString*aut(SFSpeechRecognizerAuthorizationStatus s){return s==SFSpeechRecognizerAuthorizationStatusAuthorized?@"sim":s==SFSpeechRecognizerAuthorizationStatusNotDetermined?@"perguntar":@"nao";}
static napi_value Autoriza(napi_env e,napi_callback_info i){[SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus s){diz("autorizacao",0,aut(s));}];return nada(e);}
static napi_value Estado(napi_env e,napi_callback_info i){NSString*s=[NSString stringWithFormat:@"{\"permissao\":\"%@\",\"existe\":%s,\"disponivel\":%s,\"local\":%s}",aut([SFSpeechRecognizer authorizationStatus]),rec()?"true":"false",rec().available?"true":"false",rec().supportsOnDeviceRecognition?"true":"false"];napi_value v;napi_create_string_utf8(e,s.UTF8String,NAPI_AUTO_LENGTH,&v);return v;}
static void fecha(){SFSpeechRecognitionTask*t=T;T=nil;[Q endAudio];Q=nil;atual=0;[t cancel];}
static napi_value Para(napi_env e,napi_callback_info i){fecha();return nada(e);}
static napi_value Comeca(napi_env e,napi_callback_info i){@autoreleasepool{size_t n=3;napi_value a[3];napi_get_cb_info(e,i,&n,a,nullptr,nullptr);double id,sr;napi_get_value_double(e,a[0],&id);napi_get_value_double(e,a[1],&sr);fecha();
 NSMutableArray*ctx=[NSMutableArray new];uint32_t m=0;napi_get_array_length(e,a[2],&m);for(uint32_t k=0;k<m&&k<100;k++){napi_value s;char b[200];size_t l=0;napi_get_element(e,a[2],k,&s);if(napi_get_value_string_utf8(e,s,b,sizeof b,&l)==napi_ok){NSString*x=[[NSString alloc]initWithBytes:b length:l encoding:NSUTF8StringEncoding];if(x)[ctx addObject:x];}}
 if(!rec()||!rec().available){diz("erro",id,@"indisponivel");diz("fim",id,nil);return nada(e);}
 F=[[AVAudioFormat alloc]initStandardFormatWithSampleRate:sr channels:1];SFSpeechAudioBufferRecognitionRequest*q=[SFSpeechAudioBufferRecognitionRequest new];q.shouldReportPartialResults=YES;q.taskHint=SFSpeechRecognitionTaskHintDictation;q.contextualStrings=ctx;if(rec().supportsOnDeviceRecognition)q.requiresOnDeviceRecognition=YES;Q=q;atual=id;
 T=[rec() recognitionTaskWithRequest:q resultHandler:^(SFSpeechRecognitionResult*r,NSError*er){if(r)diz(r.isFinal?"final":"parcial",id,r.bestTranscription.formattedString);if(er)diz("erro",id,[NSString stringWithFormat:@"%@ %ld %@",er.domain,(long)er.code,er.localizedDescription]);if(er||r.isFinal)diz("fim",id,nil);}];return nada(e);}}
static napi_value Audio(napi_env e,napi_callback_info i){@autoreleasepool{size_t n=1;napi_value a[1];napi_get_cb_info(e,i,&n,a,nullptr,nullptr);napi_typedarray_type t;size_t l;void*d;if(!Q||napi_get_typedarray_info(e,a[0],&t,&l,&d,nullptr,nullptr)!=napi_ok||t!=napi_float32_array||!l)return nada(e);
 AVAudioPCMBuffer*b=[[AVAudioPCMBuffer alloc]initWithPCMFormat:F frameCapacity:(AVAudioFrameCount)l];b.frameLength=(AVAudioFrameCount)l;memcpy(b.floatChannelData[0],d,l*4);[Q appendAudioPCMBuffer:b];return nada(e);}}
static napi_value Fim(napi_env e,napi_callback_info i){[Q endAudio];return nada(e);}
NAPI_MODULE_INIT(){struct{const char*n;napi_callback f;}L[]={{"liga",Liga},{"autoriza",Autoriza},{"estado",Estado},{"comeca",Comeca},{"audio",Audio},{"para",Para},{"encerra",Fim}};for(auto&x:L){napi_value v;napi_create_function(env,x.n,NAPI_AUTO_LENGTH,x.f,nullptr,&v);napi_set_named_property(env,exports,x.n,v);}return exports;}
