import type { CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { PageButtons } from "@/features/creator/pages/buttons";
import { PageConditions } from "@/features/creator/pages/conditions/page-conditions";
import { PageIdentityFrame } from "@/features/creator/pages/identity-frame";
import { PageImageFrame } from "@/features/creator/pages/image-frame";
import { PagePreview } from "@/features/creator/pages/preview";
import { PageTexts } from "@/features/creator/pages/texts";
import { PageTimestampsFrame } from "@/features/creator/pages/timestamps-frame";
import { PageVariables } from "@/features/creator/pages/variables";
import { Tool } from "@/components/shared/tool";

type PageEditorProps = {
  draft: CreatorDraft;
  page: CreatorPage;
  onChange: (page: CreatorPage) => void;
};

export const PageEditor = ({ draft, page, onChange }: PageEditorProps) => (
  <div className="flex flex-col gap-4">
    <Tool name="edit_page">
      <PageIdentityFrame draft={draft} page={page} onChange={onChange} />
    </Tool>
    <Tool name="add_variable_from_element">
      <PageVariables page={page} onChange={onChange} />
    </Tool>
    <Tool name="set_page_details">
      <PageTexts draft={draft} page={page} onChange={onChange} />
    </Tool>
    <Tool name="set_page_large_image">
      <PageImageFrame page={page} onChange={onChange} />
    </Tool>
    <Tool name="add_button">
      <PageButtons draft={draft} page={page} onChange={onChange} />
    </Tool>
    <Tool name="edit_page">
      <PageTimestampsFrame page={page} onChange={onChange} />
    </Tool>
    <Tool name="add_condition">
      <PageConditions draft={draft} page={page} onChange={onChange} />
    </Tool>
    <PagePreview draft={draft} page={page} />
  </div>
);