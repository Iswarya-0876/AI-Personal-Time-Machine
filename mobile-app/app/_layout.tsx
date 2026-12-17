import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { router, useSegments } from "expo-router";
import { getToken } from "../lib/api";
import { colors } from "../lib/theme";

export default function RootLayout() {
  const segments = useSegments();
  useEffect(() => { void getToken().then(token => { const open = segments[0] === "(auth)" || segments[0] === "onboarding"; if (!token && !open && segments.length) router.replace("/onboarding"); if (token && (open || segments.length === 0)) router.replace("/(tabs)"); }); }, [segments]);
  return <><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.bg},animation:"fade_from_bottom"}}/></>;
}
