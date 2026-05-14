import ButtonComponent from "@/components/button";
import React, { useState, useCallback } from "react";
import { Text, TouchableOpacity, View, FlatList, Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@/types/navigationTypes";
import { Ionicons } from "@expo/vector-icons";
import { styles } from "./styles";
import { DEFAULT_THEME_COLORS } from "@/utils/themeColors";
import { TransacaoStorage } from "../../storage/transacaoStorage";
import { Transacao } from "@/interface/Transacao";

type NavigationProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, "MetaAndamento">;
  route: any;
};

interface BarraDeProgressoProps {
  progresso: number;
}

const BarraDeProgresso = ({ progresso }: BarraDeProgressoProps) => {
  const porcentagem = Math.min(Math.max(progresso, 0), 100);

  return (
    <View style={styles.progressContainer}>
      <View style={styles.backgroundBar}>
        <View style={[styles.progressBar, { width: `${porcentagem}%` }]} />
      </View>
    </View>
  );
};

const MetaAndamento = ({ route, navigation }: NavigationProps) => {
  const { target } = route.params ?? {};

  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [valorAtual, setValorAtual] = useState(0);


  const percentual = target.valorTotal > 0 ? (valorAtual / Number(target.valorTotal)) * 100 : 0;

  const carregarDadosById = async () => {
    try {
      if (!target?.id) return;

      const dados = await TransacaoStorage.getLogsByTargetId(target.id);
      setTransacoes(dados);

      // Soma o total das transações (Entradas - Saídas)
      const total = dados.reduce((acc, curr) => {
        return curr.tipoTransacao === 1 ? acc - Number(curr.valor) : acc + Number(curr.valor);
      }, 0);

      setValorAtual(total);
    } catch (error) {
      console.error("Erro ao carregar:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregarDadosById();
    }, [target.id])
  );

  const handleRemove = async (item: Transacao) => {
    Alert.alert(
      "Remover Transação",
      `Deseja excluir "${item.motivo}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            await TransacaoStorage.remove(item);
            carregarDadosById(); // Recarrega para atualizar a barra e a lista
          },
        },
      ],
    );
  };

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerRight: () => (
        <TouchableOpacity
          activeOpacity={0.5}
          onPress={() => navigation.navigate("Meta", { target: target, isEditing: true })}
        >
          <Ionicons name={"pencil"} size={22} color={"#fff"} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, target]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{target.nome}</Text>

        <View style={styles.section}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
            <Text style={styles.label}>Valor Guardado</Text>
            <Text style={styles.progressText}>{percentual.toFixed(0)}%</Text>
          </View>
          
          <BarraDeProgresso progresso={percentual} />
          
          <Text style={[styles.label, { marginTop: 10 }]}>
            R$ {valorAtual.toFixed(2)} de R$ {Number(target.valorTotal).toFixed(2)}
          </Text>
        </View>

        <View style={styles.transacoesContainer}>
          <Text style={styles.transacoesTitle}>Transações</Text>

          <FlatList
            data={transacoes}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <View style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: '#eee'
              }}>
                <View style={{ flexDirection: "row", alignItems: 'center' }}>
                  <Ionicons
                    name={item.tipoTransacao === 1 ? "arrow-down-circle" : "arrow-up-circle"}
                    color={item.tipoTransacao === 1 ? "red" : DEFAULT_THEME_COLORS.mainColor}
                    size={30}
                  />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={{ fontWeight: "bold" }}>R$ {Number(item.valor).toFixed(2)}</Text>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                      <Text style={{ color: "#666", fontSize: 12 }}>
                        {new Date(item.Date).toLocaleDateString('pt-BR')}
                      </Text>
                      <Text style={{ color: "#666", fontSize: 12 }}>{item.motivo}</Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity onPress={() => handleRemove(item)}>
                  <Ionicons name="close-circle-outline" size={22} color="#ccc" />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={() => (
              <Text style={{ textAlign: "center", marginTop: 20, color: "#999" }}>
                Nenhuma transação encontrada.
              </Text>
            )}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <ButtonComponent
          title="Nova Transação"
          style={{ width: "100%" }}
          onPress={() => navigation.navigate("Transacao", { target: target })}
        />
      </View>
    </View>
  );
};

export default MetaAndamento;