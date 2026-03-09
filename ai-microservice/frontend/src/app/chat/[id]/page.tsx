"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import ChatInterface from '@/components/ChatInterface';

export default function ExistingChatPage() {
  const params = useParams();
  const id = params.id as string;

  return <ChatInterface initialChatId={id} />;
}
