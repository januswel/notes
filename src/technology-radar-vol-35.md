+++
title = "Technology Radar Volume 35 まとめ"
date = 2026-11-16T16:00:00+09:00
+++

[2026 年 11 月 4 日公開](https://www.thoughtworks.com/content/dam/thoughtworks/documents/radar/2026/11/tr_technology_radar_vol_35_en.pdf)。

https://www.thoughtworks.com/radar

[Technology Radar についてはここにまとめている](https://zenn.dev/beingish/articles/d3b2c23bcbcd6f)。

この記事では次のことがわかる。

1. 今号のテーマ
2. 各カテゴリーごとの Adopt / Caution / ピックアップを紹介
   - ピックアップは将来的に影響がありそうなものや面白そうなものを選んでいる
   - 個人的な思いなども書いているので参考に

## 過去まとめ

- [Volume 34](https://notes.januswel.com/technology-radar-vol-34/)
- [Volume 33](https://zenn.dev/beingish/articles/b2c0127a74e278)
- [Volume 32](https://zenn.dev/beingish/articles/7c67200c5a6ea9)
- [Volume 31](https://zenn.dev/beingish/articles/b6f6ae477c7ea2)
- [Volume 30](https://zenn.dev/beingish/articles/554260542fced5)
- [Volume 29](https://zenn.dev/beingish/articles/edb33ee3775169)
- [Volume 28](https://zenn.dev/beingish/articles/93d6a1a62ba100)

## 今号のテーマ

今号は薄い気がした。AI 関連の blip が並ぶのは前年から当たり前となったが、まだ成熟していなかったり微妙な blip が多い。割と素振りもしたのだが既存ツールがすでに持ってる機能だったり、一般的なユースケースでは使えないものが Trial などに並んでいる印象。

### Harness engineering at scale: 大規模なハーネスエンジニアリング

組織単位での harness engineering が普通になってきた。それに伴って Skill は個人ではなく組織で育てていくものという意識も必要となってきた。

エージェントの登場によって個が feature されてきた時代が続いたが、Skill の可搬性が高くなったことによりまた組織に回帰しているのが特徴的か。[ただしまだ協業というよりもブーストされた個が協調しやすくなるきっかけが出てきた、という段階](#Enterprise_harness_-_Assess)。


### Beyond frontier models: フロンティアモデルを越えて

どんなタスクであってもフロンティアモデルを使うべきという時代でなくなってきた。軽量モデルをサブエージェントとして使うのが常態化し、open weight も選択肢のひとつとして考慮できるようになってきた。

とはいっても、open weight は出自もあってまだ及び腰ということもあるだろう。[脅威モデリング](#Threat_modeling:_脅威モデリング)などでリスクを低減しながら使っていくというのが良いだろう。

### Putting more agents to work: より多くのエージェントに仕事をさせる

モデルが賢くなって、大きなタスクをそのまま任せられるようになってきたが、その際に複数エージェントで解決するなども普通となってきた。今はどれだけ人間が判断せずに仕事を回すか、というところにフォーカスが移ってきている。

が、そもそもまだ価値創出という点では丸投げは難しい。今は本質的でない仕事をいかにエージェントで回すかというフェイズだ。

### Constructing the AI factory: AI による工場を構築する

open weight モデルをホスティングしたりすることで、フロンティアモデルへのトークン使用量がインフラ維持の費用に変わってくるということらしい。そのための技術もいろいろ出てきている。

が、本当にそうなるかは疑問だ。フロンティアモデルでなければ解決できない領域はあるわけで、そこはいまだにトークンに縛られている。また、今後オープンになるかというとセキュリティなど考慮して当面は出てこないだろうという予想も立つ。工場で何作るの、という議論も抜けている。


## Techniques

### Adopt

#### [Agent sandboxing: エージェントをサンドボックスに閉じ込める](https://www.thoughtworks.com/radar/techniques/agent-sandboxing)

鉄板になった sandboxing。初登場 Adopt 入りだが、[coding agent に限った言及は前号で出ている](https://www.thoughtworks.com/radar/techniques/sandboxed-execution-for-coding-agents)。

実際やってみるとわかると思うが、許可するコマンドや通信先などを細かく把握する必要がある。初期は少し時間かかるということと、定期的な棚卸しが必要となる。専門家としては非専門家の相談に乗ることも含めて意識するとよいだろう。


#### [Mutation testing: ミューテーションテスト](https://www.thoughtworks.com/radar/techniques/mutation-testing)

前回 Trial からの Adopt 入り。

生成結果のレビューではテストケースが揃っているか、がひとつの確認項目だ。が、揃っていることを確認したとしても、それぞれのテストの中身までちゃんと見切るのは難しい。物量がヤバい。

こういうときに使えるのがミューテーションテストだ。各言語やテストランナーでライブラリーが提供されているので適宜調べて使うとよい。注意点として、ちゃんとやると実行時間がすごいことになるので夜中に回すなど、テンポを崩さないようなタイミングで定期的に実行すると良いだろう。


#### [Path-to-production mapping: 本番環境までの仕事のマッピング](https://www.thoughtworks.com/radar/techniques/path-to-production-mapping)

2022 年から 4 年ぶり 2 回目の Adopt 入り。

本番環境に価値を提供するまでに何をしているかを洗い出して、それぞれのステップのペインを明確化しボトルネックを探す、という手法のようだ。Value Stream Mapping ベースで Continuous Delivery を煮詰めていくとここに到達する、的なハナシ。

なのだが、これ説明がよくわからない。

> making it essential for teams to optimize the end-to-end flow of software

end-to-end で最適化と書いてある。

> from the developer workstation all the way to production

が、開発者のマシンからしか想定されていない。ユーザー価値の創出がアウトカムなので範囲が狭すぎる。Path-to-production mapping は関係者全員でやるものと書かれているので、この範囲だと何も言うことないひといそうだな、という。

開発者が全部判断してプロダクト作ります、というのもできるとは思うし、ある程度の規模であればそのほうが速い、というのはありそうだがそこまでは読み取れないし、非常に好意的に解釈して developer に PdM も含まれていると取るか、受託開発している ThoughtWorks だからこんなハナシになっている、ということかもしれない。

振り返りの手法のひとつとして、持っておいてもいいとは思うが範囲は全体が良い気がする。時間足りなければ細分化していくでもいいはず。


#### [Post-quantum cryptography: 耐量子暗号](https://www.thoughtworks.com/radar/techniques/post-quantum-cryptography)

初登場 Adopt 入り。

https://globalriskinstitute.org/publication/quantum-threat-timeline-report-2025b/

すでにあと 10 年で 50% 弱くらいの確率で量子コンピューターが現行暗号をやぶれるという見通しらしく、さらにどんどんこの確率が上がっているらしい。早いとこだと 2029 年には対応完了せねば、とか言っているところもあってかなり現実的な問題になってきた。

早めに対応せねばならない理由としては [HNDL](https://en.wikipedia.org/wiki/Harvest_now,_decrypt_later) がある。

[ブラウザーは割と対応済み](https://radar.cloudflare.com/post-quantum)らしいので、サービス提供側として対応すれば良いという状況になってきた。


#### [Progressive context disclosure: コンテキストの段階的開示](https://www.thoughtworks.com/radar/techniques/progressive-context-disclosure)

前号 Trial で初出からの Adopt 入り。

多様な目的に応じて段階的に知識を注入できるようにしておく方式を指す。

実用的なところでは Skill などだろうか。description の調整が大変、つまり追加読み込みのトリガーを同設計するかというペインもあるが、現代では鉄板の知識といって差し支えないだろう。


#### [Threat modeling: 脅威モデリング](https://www.thoughtworks.com/radar/techniques/threat-modeling)

1 年ぶり 6 回目の Adopt。多いな。

AI がすでに脅威になっているので、それも含めて脅威の棚卸しをしよう、という主張に変わってきている。

さらに [AI 使ってやった気になるのを防ぐため](https://notes.januswel.com/conscious-of-the-unconscious/)なのか、人間が主導すべきという制約も課している。とは言っても脅威モデリングってなんじゃい、どうすればいいんじゃい、という人間のほうが多いと思うのではじめ方なんかを。

- 月イチで時間区切ってやる
- システム全体だと大変すぎて断念するので、最近いじったものや触る予定のあるものを対象にする
- [Shostack の 4 つの質問](https://github.com/adamshostack/4QuestionFrame)あたりからはじめる
    - 紹介されている MITRE ATLAS とか MAESTRO は余裕出てきてから見るのがオススメ、こいつらは重い


### Caution

#### [Agent instruction bloat: エージェントへの指示の肥大化](https://www.thoughtworks.com/radar/techniques/agent-instruction-bloat)

半年ぶり 2 回目の Caution。

定期的な棚卸しをしましょうね、というだけのハナシなんだが、有用そうなものを突っ込んでそのままにしている人が多いのかしら。

話題にもなった Claude Code のシステムプロンプトの削減のハナシにも言及しているが、少なくとも Fable クラスが前提のハナシだし、まともな日本語は期待できないのでドキュメントは細かく矯正する必要がある。[うちも Skill 組んでる](https://github.com/being-ish/agent-skills/blob/main/plugins/ja-markdown-style/skills/ja-markdown-style/SKILL.md)。


#### [Agent skill cognitive surrender: エージェントスキルへの cognitive surrender](https://www.thoughtworks.com/radar/techniques/agent-skill-cognitive-surrender)

今号初出。

1. Skill に書かれている指示はセキュリティ観点で必ずチェックすべき
2. 既存指示とのコンフリクトがあるとトークン無駄遣いするし出力が安定しないのでチェックしたほうがいい
3. モデルの改善によって、既存の指示が不必要になることもあるので棚卸ししたほうがいい

というあたり。1 は must ということと、全部考慮するとプラグインとしてまるまるインストールして取り込む、というのがそもそも不可能なことがわかる。


#### [AI-accelerated shadow IT: AI が加速するシャドウ IT](https://www.thoughtworks.com/radar/techniques/ai-accelerated-shadow-it)

4 号連続登場、前号から Caution、その前は Hold。

AI に頼むと機能的には問題ないものが出てくるようになったが、セキュリティや保守性、運用に難があることが多い。

セキュリティだけは厳格に、他のものは率先してサポートすることで個人や部署の歩みを止めないようにしようという主張がなされている。


#### [AI-driven documentation sprawl: AI によるドキュメントの乱立](https://www.thoughtworks.com/radar/techniques/ai-driven-documentation-sprawl)

初登場 Caution。

ドキュメント書かせるとそれっぽいものを大量に出力するが、それが罠という blip。coding agent がアクセスできる位置にあるとコンテキストを圧迫するし、古い情報が残っていると判断を誤まる。

情報を整理して必要なもののみ書くようにすべきだが、AI は基本的に冗長な出力をするので最終的に人力になってくるので大変。人力でやらないといけないとなると読みやすさなども関連してくるのでさらにやることが増える。コードと違ってテストや証明ができないし。


#### [Blanket frontier model usage: フロンティアモデルの一律利用](https://www.thoughtworks.com/radar/techniques/blanket-frontier-model-usage)

初登場 Caution。

目的に応じてモデルを使い分けなさい、という blip。フロンティアモデルは時間的にも金銭的にもコスト面で大きいため、単純な作業やサブエージェントには軽量なものやローカルモデルを使いましょうね、というもの。


#### [Coding throughput as a measure of productivity: 生産性指標としてのコーディングスループット](https://www.thoughtworks.com/radar/techniques/coding-throughput-as-a-measure-of-productivity)

前号から続いて 2 回目の Caution。

コード行数は昔から特に意味のない指標だったが、今はもうネガティブな指標になっている。生成させたものはかなり冗長だったり、一部は変にシュッとしていたりするのでこの指標からは何もわからないんじゃないかな。

現状を把握するためのとっかかりとしては [DORA メトリクス](https://dora.dev/)とか使いましょう。


#### [Human-in-the-loop theater: 形だけの human-in-the-loop](https://www.thoughtworks.com/radar/techniques/human-in-the-loop-theater)

初登場 Caution。

AI から承認を求められたときにきちんと判断せず「ヨシ！」としてしまうことを指している。何が問題かというとそのまま AI がアクションを起こしたときに被害が出ることを認識できないし、中身を理解していないので責任を取れない。cognitive debt も溜まっていく。

人間が判断できないことまで判断させている、というのが背景にあるらしい。大量の diff、専門外の判断などなど。そもそも仕組みとしてそれがおかしいと思わなければ改善しようがないが、たぶん AI 導入しましょうというだけの組織では容易にこの状態に陥る。


#### [Meat proxy: 人間による代行](https://www.thoughtworks.com/radar/techniques/meat-proxy)

初登場 Caution。

AI に書かせたものをそのまま別メンバーや他人に渡して、その方に判断を委ねることを指している。負担を強いているし、生成方法がわからんので読み解くのが難しい部分も出るだろうし、マイナス要因。

[こういう議論は前号出たときにやっていた](https://notes.januswel.com/conscious-of-the-unconscious/)。


#### [Naive context compression: 素朴なコンテキスト圧縮](https://www.thoughtworks.com/radar/techniques/naive-context-compression)

コンテキストを圧縮するだけではキャッシュミスしたり情報欠落したりするので、自分で圧縮する場合はどちらも意識した設定をしましょう、という blip。

エージェントに付属の圧縮ツールだとこのへんクリアされている。

まあイマドキのデカいコンテキスト長使い切るのも珍しいと思うので考えるべきときが来たらちゃんとやろうね、というくらいの心構えで良い。


#### [Stacked pull requests](https://www.thoughtworks.com/radar/techniques/stacked-pull-requests)

初登場 Caution。

そもそも Stacked PR 使うような場面が来ること自体おかしいので、事前にタスクを分割しときなさいよ、という主張。

確かに実作業で使う場面ないかも？


### ピックアップ

#### [Subagents for better context management: コンテキスト管理のためのサブエージェント](https://www.thoughtworks.com/radar/techniques/subagents-for-better-context-management) - Trial

初登場 Trial。

調査や単純な作業などのサブタスクをエージェントに任せるとコンテキストを圧迫しないからいいよ、というもの。後続に関係が薄い詳細がコンテキストに載ると attention が分散しちゃって context rot を起こすので、結果だけあればいいけど調査が必要などはサブエージェントにやらせて結果だけ受け取る、ということをする。

claude.ai などベンダーから提供されているものであれば普通にやってくれるものなので意識していないかもしれないが、自前で組む場合は設計に織り込むといいだろう。


#### [Agent suggestion box](https://www.thoughtworks.com/radar/techniques/agent-suggestion-box) - Assess

初登場 Assess。

最近のモデルは性能が高い分、多少のつまづきは自分で越えながらタスクを終えてしまうが、毎回同じことやってるなら対処しようね、ということでエージェントからの報告を貯める場所を作り、そこからの改善提案をさせるという blip。

[紹介例](https://lovable.dev/blog/we-gave-our-agent-a-vent-tool)では改善案を PR にしたためさせるところまでやっているが、一気にそこまでやると大変なので、まずどういうつまづきがあったのかだけでも収集するとよいだろう。

最低限の Skill は実装してみたので参考に。

https://github.com/being-ish/agent-skills/tree/main/plugins/suggestion-box


#### [Enterprise harness](https://www.thoughtworks.com/radar/techniques/enterprise-harness) - Assess

初登場 Assess。

企業単位で開発プロセスを共有するように、エージェントのためのハーネスも共有していこうという blip。

規模が大きくなると生成結果の質の担保やコスト削減などで効く手法だが、それ以上に重要なのは [shared mental model](https://psychiatry.ucsd.edu/research/programs-centers/instep/tools-resource/definitions/emergent-states/cognitive-emergent-states/shared-mental-model.html) の構築に役立つことだ。ハーネスの整備は判断基準などの明文化圧力となるので、企業やチームメンバーがそれを読むことで認識が揃うきっかけとなる。


## Platforms

### Adopt

#### [VictoriaMetrics](https://www.thoughtworks.com/radar/platforms/victoriametrics)

初登場は 2022 年で Trial、4 年経って Adopt 入り。

https://victoriametrics.com/

高負荷、高カーディナリティに耐えられるらしい。


### Caution

なし。


### ピックアップ

なし。


## Tools

### Adopt

#### [mise](https://www.thoughtworks.com/radar/tools/mise)

前号に引き続き Adopt。

https://mise.jdx.dev/

もうこいつだけでいいんじゃないかな、というくらい楽。[タスク定義と実行もできる](https://mise.jdx.dev/tasks/task-configuration.html)ので依存も減る。


#### [OpenAI Codex](https://www.thoughtworks.com/radar/tools/openai-codex)

前号 Trial からの Adopt 入り。

https://learn.chatgpt.com/ja-JP/docs


#### [OpenCode](https://www.thoughtworks.com/radar/tools/opencode)

前号 Assess からの Adopt 入り。

https://opencode.ai/


### Caution

なし。


### ピックアップ

#### [Beads](https://www.thoughtworks.com/radar/tools/summary/beads) - Trial

https://github.com/gastownhall/beads

タスク群とその依存関係を含めて管理するためのツール。

素振りしてみたが、エージェントに大規模なタスクを渡してプランニングからしてもらうときに使うのが良さそうだ。というのも 10 人程度までのチームでしかうまくタスクのマージができないことと、複数 repo をまだうまく扱えないため。計画役のエージェントにこれ使って計画作って別のエージェントにタスク割り振ってね、というようなユースケースだと思う。


## Languages & Frameworks

### Adopt

#### [Open Data Contract Standard (ODCS)](https://www.thoughtworks.com/radar/languages-and-frameworks/open-data-contract-standard-odcs)

初登場 Adopt。

https://bitol-io.github.io/open-data-contract-standard/latest/

データの集積側と利用側双方で、どういった定義なのかを共有するためのもの。

ここから DDL も吐き出せるのでアプリ開発にも使えるかと思いきや、`ALTER` 文などは吐き出してくれないらしいので使えない。データをちゃんと設計しつつもあまり変わらなく、不特定多数から読まれる、ログ基盤のようなもので使うと良さそう。


### Caution

なし。


### ピックアップ

#### [Quint](https://www.thoughtworks.com/radar/languages-and-frameworks/quint) - Assess

初登場 Assess。

https://quint.sh/

並行処理を想定した仕様記述言語。TypeScript ライクな言語で書ける。TOCTOU やトランザクションの微妙なところなどをテストできるので安心感が上がる。
