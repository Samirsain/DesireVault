import { Film } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DesireLogo } from "@/components/brand/DesireLogo";

export default function NotFound() {
  return (
    <Center minHeight="100vh" padding={6}>
      <VStack gap={6} width="100%" maxWidth={440} hAlign="center">
        <DesireLogo href="/" />
        <Card padding={6} width="100%" elevation="med">
          <VStack gap={4} hAlign="center">
            <VStack
              padding={3}
              className="rounded-2xl bg-[#F9EDF1] border border-[#9E2248]/20 text-[#9E2248]"
            >
              <Film className="size-7" />
            </VStack>
            <Heading level={1} type="display-3" justify="center">
              Release Unavailable
            </Heading>
            <Text size="sm" color="secondary" justify="center">
              This exclusive video link does not exist or has been disabled by the creator.
            </Text>
            <Button
              href="/"
              variant="primary"
              size="lg"
              width="100%"
              label="Return to Catalog"
            />
          </VStack>
        </Card>
      </VStack>
    </Center>
  );
}
