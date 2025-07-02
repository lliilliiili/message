"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useEffect, useMemo, useState } from "react";

interface AnimatedListProps {
  className?: string;
  children: ReactNode;
  delay?: number;
}

export const AnimatedList = ({
  className,
  children,
}: AnimatedListProps) => {
  const childrenArray = Array.isArray(children) ? children : [children];
  return (
    <div className={cn("relative", className)}>
      <AnimatePresence>
        {childrenArray.map((child, i) => (
          <motion.div
            key={(child as any).key || i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20, transition: { duration: 0.4 } }}
            transition={{
                duration: 0.3,
            }}
          >
            {child}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
