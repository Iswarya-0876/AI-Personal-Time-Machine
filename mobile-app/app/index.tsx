import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { getToken } from "../lib/api";
import { colors } from "../lib/theme";
export default function Splash(){useEffect(()=>{const t=setTimeout(()=>void getToken().then(token=>router.replace(token?"/(tabs)":"/onboarding")),650);return()=>clearTimeout(t)},[]);return <View style={{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:colors.bg}}><Text style={{fontSize:44}}>◉</Text><Text style={{color:colors.text,fontWeight:"800",fontSize:23,marginTop:12}}>AI Personal Time Machine</Text><Text style={{color:colors.muted,marginTop:8}}>Your story. Your possibilities.</Text><ActivityIndicator color={colors.cyan} style={{marginTop:25}}/></View>}
