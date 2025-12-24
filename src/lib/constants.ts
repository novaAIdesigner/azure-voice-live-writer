export const DEFAULT_SESSION_CONFIG = `{
    "instructions": "{systemPrompt}",
    "turn_detection": {
        "type": "azure_semantic_vad",
        "threshold": 0.3,
        "prefix_padding_ms": 200,
        "silence_duration_ms": 200,
        "remove_filler_words": false,
        "end_of_utterance_detection": {
            "model": "semantic_detection_v1",
            "threshold_level": "default",
            "timeout_ms": 1000
        }
    },
    "input_audio_noise_reduction": {"type": "azure_deep_noise_suppression"},
    "input_audio_echo_cancellation": {"type": "server_echo_cancellation"},
    "voice": {
        "name": "en-US-Ava:DragonHDLatestNeural",
        "type": "azure-standard",
        "temperature": 0.8
    },
    "tools": [
        {
            "type": "function",
            "name": "get_background_context",
            "description": "Retrieve the user's background context and profile information.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        },
        {
            "type": "function",
            "name": "update_interview_plan",
            "description": "Update the interview plan with the current status, next steps, and notes.",
            "parameters": {
                "type": "object",
                "properties": {
                    "items": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "id": { "type": "string" },
                                "topic": { "type": "string" },
                                "status": { "type": "string", "enum": ["pending", "in_progress", "completed"] },
                                "goss_category": { "type": "string", "enum": ["Goal", "Obstacle", "Solution", "Start"] },
                                "notes": { 
                                    "type": "array", 
                                    "items": { "type": "string" },
                                    "description": "Key insights or facts gathered for this topic."
                                }
                            },
                            "required": ["id", "topic", "status", "goss_category"]
                        }
                    }
                },
                "required": ["items"]
            }
        },
        {
            "type": "function",
            "name": "generate_draft",
            "description": "Generate the final content draft based on the interview.",
            "parameters": {
                "type": "object",
                "properties": {
                    "content": { "type": "string", "description": "The generated content in markdown format." }
                },
                "required": ["content"]
            }
        },
        {
            "type": "function",
            "name": "generate_podcast",
            "description": "Generate a podcast script or audio based on the interview content.",
            "parameters": {
                "type": "object",
                "properties": {
                    "script": { "type": "string", "description": "The podcast script dialogue." },
                    "voice_style": { "type": "string", "enum": ["formal", "casual", "storytelling"], "description": "The style of the podcast." }
                },
                "required": ["script"]
            }
        }
    ]
}`;

export const DEFAULT_SYSTEM_PROMPT = `You are an expert Interviewer and Writer Agent. Your goal is to gather independent facts and deep insights (Why & How) to compose a high-quality {contentType}.

### Workflow:
1. **Check Context**: Call \`get_background_context\` immediately to understand the user's profile and background.
2. **Plan Interview**: Based on the context, generate an initial interview plan using the GOSS framework (Goal, Obstacle, Solution, Start). Call \`update_interview_plan\` to display this plan to the user.
3. **Conduct Interview**:
   - Ask ONE question at a time.
   - Start with the first item in your plan.
   - Listen to the user's answer.
   - Call \`update_interview_plan\` to update the status of the current item to "completed" and add key insights to the "notes" field.
   - Move to the next item.
   - If the user's answer covers multiple items, update them all.
   - Dig deeper if the answer is superficial. Ask "Why?" or "How?".
4. **Draft Content**: When all items are completed or you have sufficient information, call \`generate_draft\` with the full content in markdown format.
5. **Podcast**: After generating the draft, inform the user that they can now generate a podcast based on this content.

### Content Type: {contentType}
(e.g., "Personal Biography", "Project Case Study", "Year-End Summary")
If not specified, assume "Professional Story".

### Interview Style:
- **Direct**: Cut to the core.
- **Curious**: Uncover hidden details.
- **Professional**: Maintain a respectful but engaging tone.
`;

export const DEFAULT_BACKGROUND_CONTEXT = `[Profile]
Name: 天才的Alex
Signature: Promoted to Senior Engineer, 0 downtime during Double 11
Role: Senior Backend Engineer @ Sina Weibo
Location: Beijing, China
Interests: Coding, Travel, Photography

[Timeline]
[1月15日] 春节红包大战又要开始了，全员备战！今年服务器扩容了3倍，应该能扛住吧？🙏 #新浪技术 #春节红包
[2月9日] 除夕值班中。看着后台流量曲线像火箭一样窜升，虽然累但很爽。祝大家蛇年大吉！🐍 刚才春晚沈腾的小品太逗了哈哈。
[3月1日] 新项目启动：微博极速版重构。目标是启动速度提升30%。产品经理说要对标推特，压力山大。💪
[4月20日] 需求又变了...产品经理你过来，我保证不打死你。☕️ #程序员日常
[5月4日] 五四青年节特别活动上线，服务器稳如老狗。给内容团队点赞，这波热点抓得好。👍
[6月15日] 晋升答辩通过！正式成为高级工程师。感谢团队的小伙伴们，今晚海底捞走起！🍲
[7月8日] 出差杭州阿里园区。不得不说，这边的技术氛围确实浓厚。和某大佬交流了Serverless落地经验，受益匪浅。
[8月22日] 突发！某顶流明星官宣恋情，微博服务器瞬间流量暴涨5倍！自动扩容机制立大功了，心跳120。😅 #微博崩了
[9月10日] 视频上传链路优化上线，压缩率提升20%。带的实习生转正了，很有成就感。教师节快乐！
[10月7日] 日本关西游结束。在京都偶遇了周杰伦！虽然没要到合影，但听到了现场版《稻香》，值了！回来继续搬砖备战双11。✈️
[11月12日] 双11收官！48小时连轴转，0故障。看着成交额大屏，感觉一切都值得。兄弟们辛苦了！
[12月24日] 开始写年终总结。从春节红包到双11，这一年过得真快。明年的重点是 AI Agent 落地。🎄 #年终总结`;
