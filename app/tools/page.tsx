import type { Metadata } from "next";

import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/common/Container";
import { JsonLd } from "@/components/common/JsonLd";
import { ToolCard, ToolIndex } from "@/components/common/ToolCard";
import { toolCategories, tools } from "@/lib/tools-registry";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = pageMetadata({
  title: "お金の計算ツール一覧｜手取り・税金・ふるさと納税・退職金を無料で計算",
  description:
    "給料の手取り、フリーランス・副業の税金、ふるさと納税の上限額、ボーナス・退職金・贈与税、住宅ローン、NISA・iDeCoを計算できるツールの一覧です。すべて登録不要・無料で使えます。",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <Container className="py-10">
      <JsonLd
        data={itemListJsonLd(
          tools.map((tool) => ({
            name: tool.title,
            url: `${siteConfig.url}${tool.href}`,
          })),
        )}
      />
      <Breadcrumb
        items={[
          { name: "ホーム", href: "/" },
          { name: "ツール一覧", href: "/tools" },
        ]}
      />
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
        お金の計算ツール一覧
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        目的に合わせて計算ツールを選べます。すべて登録不要・無料でご利用いただけます。
      </p>
      <div className="mt-10 flex flex-col gap-12">
        {toolCategories.map((category) => {
          const categoryTools = tools.filter(
            (tool) => tool.category === category.id,
          );
          if (categoryTools.length === 0) return null;
          return (
            <section key={category.id}>
              <h2 className="text-xl font-bold">
                {category.name}
                <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">
                  {categoryTools.length}件
                </span>
              </h2>
              <div className="mt-4">
                <ToolIndex>
                  {categoryTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </ToolIndex>
              </div>
            </section>
          );
        })}
      </div>
    </Container>
  );
}
