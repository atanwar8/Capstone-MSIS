import { Composition, Folder } from "remotion";
import { RipplePromo } from "./RipplePromo";
import { AssistantScene } from "./scenes/AssistantScene";
import { Product } from "./scenes/Product";
import { Intro, Outro, Pivot, Problem } from "./scenes/Titles";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="RipplePromo" component={RipplePromo} durationInFrames={1800} fps={30} width={1920} height={1080} />
    <Folder name="Scenes">
      <Composition id="Intro" component={Intro} durationInFrames={110} fps={30} width={1920} height={1080} />
      <Composition id="Problem" component={Problem} durationInFrames={240} fps={30} width={1920} height={1080} />
      <Composition id="Pivot" component={Pivot} durationInFrames={100} fps={30} width={1920} height={1080} />
      <Composition id="Product" component={Product} durationInFrames={920} fps={30} width={1920} height={1080} />
      <Composition id="Assistant" component={AssistantScene} durationInFrames={370} fps={30} width={1920} height={1080} />
      <Composition id="Outro" component={Outro} durationInFrames={145} fps={30} width={1920} height={1080} />
    </Folder>
  </>
);
